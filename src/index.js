/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

// Simple rule-based summarizer (fallback if AI unavailable)
function summarizeWithRules(text) {
	let cleaned = text.trim().replace(/\s+/g, ' ');

	if (cleaned.length < 50) {
		const lower = cleaned.toLowerCase();
		if (lower === 'hello') {
			return '"Hello" is a word commonly used to start a conversation.';
		}
		return shortPhraseSummary(cleaned);
	}

	// Simple extraction: take first meaningful sentence
	let sentences = cleaned.match(/[^.!?]+[.!?]+/g) || [cleaned];
	let summary = sentences[0].trim();

	if (summary.length > 150) {
		summary = summary.substring(0, 150) + '...';
	}

	return summary;
}

function shortPhraseSummary(text) {
	return `"${text}" is a brief phrase that ${getSimpleAnalysis(text)}.`;
}

function getSimpleAnalysis(text) {
	const lower = text.toLowerCase();

	if (lower === 'hello') {
		return 'is a word commonly used to start a conversation';
	}
	if (lower.includes('bad') || lower.includes('ugly') || lower.includes('slow')) {
		return 'describes problems or criticisms';
	}
	if (lower.includes('made') || lower.includes('built') || lower.includes('created')) {
		return 'refers to something that was constructed or developed';
	}

	return 'conveys information or expression';
}

// Sodeom AI summarizer
async function summarizeWithSodeom(text) {
	try {
		const instruction = `Summarize this text in 1-2 clear sentences in simple English. Fix grammar, remove repetition, and keep the original meaning. Text: ${text}`;
		const url = `https://sodeom.com/ai?query=${encodeURIComponent(instruction)}`;
		const res = await fetch(url);
		if (!res.ok) return null;
		const data = await res.json();
		if (data && typeof data.answer === 'string') {
			return data.answer.trim();
		}
	} catch (error) {
		console.log('Sodeom unavailable, using fallback:', error.message);
	}
	return null;
}

// Main handler
export default {
	async fetch(request, env, ctx) {
		// Only accept POST requests to /summarize
		if (request.method !== 'POST') {
			return new Response(JSON.stringify({ error: 'Method not allowed. Use POST /summarize' }), {
				status: 405,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		if (!request.url.endsWith('/summarize')) {
			return new Response(JSON.stringify({ error: 'Endpoint not found. Use POST /summarize' }), {
				status: 404,
				headers: { 'Content-Type': 'application/json' },
			});
		}

		try {
			// Parse request body
			const { text } = await request.json();

			// Validate input
			if (!text || typeof text !== 'string') {
				return new Response(JSON.stringify({ error: 'Invalid input. Provide a "text" field.' }), {
					status: 400,
					headers: { 'Content-Type': 'application/json' },
				});
			}

			if (text.trim().length === 0) {
				return new Response(JSON.stringify({ error: 'Text cannot be empty.' }), {
					status: 400,
					headers: { 'Content-Type': 'application/json' },
				});
			}

			if (text.length > 3000) {
				return new Response(JSON.stringify({ error: 'Text too long. Maximum 3000 characters.' }), {
					status: 400,
					headers: { 'Content-Type': 'application/json' },
				});
			}

			// Use Sodeom API, fallback to rules if unavailable
			let summary = await summarizeWithSodeom(text);
			if (!summary) {
				summary = summarizeWithRules(text);
			}

			return new Response(JSON.stringify({ summary }), { status: 200, headers: { 'Content-Type': 'application/json' } });
		} catch (error) {
			return new Response(JSON.stringify({ error: 'Internal server error', details: error.message }), {
				status: 500,
				headers: { 'Content-Type': 'application/json' },
			});
		}
	},
};
