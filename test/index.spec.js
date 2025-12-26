import { createExecutionContext, env, waitOnExecutionContext } from 'cloudflare:test';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import worker from '../src';

// Mock the Sodeom API
beforeAll(() => {
	global.fetch = vi.fn((url, options) => {
		if (url.includes('sodeom.com')) {
			// Extract the original query to determine response
			const urlObj = new URL(url);
			const query = urlObj.searchParams.get('query') || '';

			let mockAnswer = 'This is a mock summary.';
			if (query.toLowerCase().includes('hello')) {
				mockAnswer = '"Hello" is a word commonly used to start a conversation.';
			} else if (query.toLowerCase().includes('bad')) {
				mockAnswer = 'The text describes problems or criticisms about a tool or service.';
			} else if (query.toLowerCase().includes('website')) {
				mockAnswer = 'Someone created a website but it has visual and performance issues.';
			}

			return Promise.resolve(
				new Response(
					JSON.stringify({
						answer: mockAnswer,
					}),
					{ status: 200, headers: { 'Content-Type': 'application/json' } }
				)
			);
		}
		return fetch(url, options);
	});
});

async function call(request) {
	const ctx = createExecutionContext();
	const res = await worker.fetch(request, env, ctx);
	await waitOnExecutionContext(ctx);
	return res;
}

describe('CleanSummary API', () => {
	it('rejects non-POST methods', async () => {
		const req = new Request('http://example.com/summarize');
		const res = await call(req);
		expect(res.status).toBe(405);
		const body = await res.json();
		expect(body.error).toContain('Method not allowed');
	});

	it('rejects wrong path', async () => {
		const req = new Request('http://example.com/other', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ text: 'Hello' }),
		});
		const res = await call(req);
		expect(res.status).toBe(404);
	});

	it('returns summary for "Hello" matching example intent', async () => {
		const req = new Request('http://example.com/summarize', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ text: 'Hello' }),
		});
		const res = await call(req);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(typeof data.summary).toBe('string');
		expect(data.summary).toMatch(/Hello/i);
		expect(data.summary).toMatch(/start a conversation/i);
		expect(data.summary.length).toBeLessThanOrEqual(200);
	});

	it('summarizes negative feedback text', async () => {
		const text = 'This tool is bad because it has too many useless features and bad design.';
		const req = new Request('http://example.com/summarize', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ text }),
		});
		const res = await call(req);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(typeof data.summary).toBe('string');
		expect(data.summary.length).toBeGreaterThan(10);
		expect(data.summary.length).toBeLessThanOrEqual(200);
	});

	it('summarizes site complaint text', async () => {
		const text = 'I made a website but it looks ugly and slow.';
		const req = new Request('http://example.com/summarize', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ text }),
		});
		const res = await call(req);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(typeof data.summary).toBe('string');
		expect(data.summary.length).toBeGreaterThan(10);
		expect(data.summary.length).toBeLessThanOrEqual(200);
	});

	it('validates empty text', async () => {
		const req = new Request('http://example.com/summarize', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ text: '   ' }),
		});
		const res = await call(req);
		expect(res.status).toBe(400);
	});
});
