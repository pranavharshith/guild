import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const ALLOWED_ORIGINS = new Set([
  'https://pranavharshith.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:4173',
]);

function buildCorsHeaders(origin: string | null): Record<string, string> {
  const allowOrigin = origin && ALLOWED_ORIGINS.has(origin)
    ? origin
    : 'https://pranavharshith.github.io';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req.headers.get('origin'));

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const correlationId = req.headers.get('x-correlation-id') || crypto.randomUUID();
    const { submissionId, decision, feedback, idempotencyKey } = await req.json();
    if (!submissionId || !['Approved', 'Changes Requested'].includes(decision)) {
      return new Response(JSON.stringify({ error: 'Invalid submissionId or decision', correlationId }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'x-correlation-id': correlationId },
      });
    }

    const { data, error } = await supabase.rpc('review_quest_submission', {
      p_submission_id: submissionId,
      p_decision: decision,
      p_feedback: typeof feedback === 'string' ? feedback.slice(0, 1000) : '',
      p_idempotency_key: typeof idempotencyKey === 'string' ? idempotencyKey.slice(0, 128) : null,
    });

    if (error) {
      console.error(JSON.stringify({ correlationId, operation: 'review_quest_submission', status: 'failed' }));
      return new Response(JSON.stringify({ error: error.message, correlationId }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'x-correlation-id': correlationId },
      });
    }

    return new Response(JSON.stringify({ ok: true, result: data, correlationId }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json', 'x-correlation-id': correlationId },
    });
  } catch (err) {
    console.error(JSON.stringify({ operation: 'award-quest-xp', status: 'error' }));
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
