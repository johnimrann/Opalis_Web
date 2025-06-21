/// <reference types="https://deno.land/x/xhr@0.3.0/mod.ts" />
/// <reference lib="deno.ns" />
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface ChatRequest {
  messages: Array<{
    role: 'system' | 'user' | 'assistant'
    content: string
  }>
  sessionId: string
}

interface OpenRouterResponse {
  choices: Array<{
    message: {
      content: string
    }
  }>
}

serve(async (req) => {
  // Configuration CORS
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  }

  // Gérer les requêtes OPTIONS (preflight)
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Vérifier la méthode HTTP
    if (req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Méthode non autorisée' }),
        { 
          status: 405, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Parser le body de la requête
    const { messages, sessionId }: ChatRequest = await req.json()

    // Validation des données d'entrée
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Messages requis et doivent être un tableau non vide' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Validation de la structure des messages
    const validMessages = messages.every(msg => 
      msg.role && msg.content && 
      ['system', 'user', 'assistant'].includes(msg.role)
    )

    if (!validMessages) {
      return new Response(
        JSON.stringify({ error: 'Format de messages invalide' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Limitation de la longueur des messages (augmentée pour permettre des conversations plus longues)
    const totalLength = messages.reduce((sum, msg) => sum + msg.content.length, 0)
    if (totalLength > 15000) {
      return new Response(
        JSON.stringify({ error: 'Messages trop longs (limite: 15000 caractères)' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Récupérer la clé API OpenRouter depuis les secrets Supabase
    const openrouterKey = Deno.env.get('OPENROUTER_API_KEY')
    if (!openrouterKey) {
      console.error('Clé API OpenRouter non configurée')
      return new Response(
        JSON.stringify({ 
          error: 'Configuration serveur manquante',
          fallback: getFallbackResponse()
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Initialiser Supabase pour le logging (optionnel)
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Logger la requête (optionnel)
    console.log(`[API Call] Session: ${sessionId} - Messages: ${messages.length}`)

    // Appel à l'API OpenRouter
    const openrouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openrouterKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://opalis.ai',
        'X-Title': 'Opalis AI'
      },
      body: JSON.stringify({
        model: 'mistralai/mistral-small-3.1-24b-instruct:free:nitro',
        messages: messages,
        max_tokens: 1000,
        temperature: 0.7
      })
    })

    if (!openrouterResponse.ok) {
      const errorData = await openrouterResponse.json()
      console.error('Erreur API OpenRouter:', errorData)
      
      return new Response(
        JSON.stringify({ 
          error: 'Erreur API OpenRouter',
          fallback: getFallbackResponse()
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    const openrouterData: OpenRouterResponse = await openrouterResponse.json()
    const aiResponse = openrouterData.choices[0].message.content

    // Optionnel: Sauvegarder la conversation en base
    try {
      await supabase.from('messages').insert([
        {
          session_id: sessionId,
          role: 'user',
          content: messages[messages.length - 1].content,
          created_at: new Date().toISOString()
        },
        {
          session_id: sessionId,
          role: 'assistant',
          content: aiResponse,
          created_at: new Date().toISOString()
        }
      ])
    } catch (dbError) {
      console.warn('Erreur lors de la sauvegarde en base:', dbError)
      // Ne pas faire échouer la requête pour une erreur de sauvegarde
    }

    // Retourner la réponse
    return new Response(
      JSON.stringify({
        success: true,
        response: aiResponse,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Erreur dans la fonction chat-ai:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Erreur interne du serveur',
        fallback: getFallbackResponse()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

// Fonction de réponse de secours
function getFallbackResponse(): string {
  const fallbacks = [
    "Je comprends votre question. Pouvez-vous la reformuler différemment ?",
    "C'est une excellente question. Laissez-moi réfléchir à cela.",
    "Je vois ce que vous voulez dire. Continuons notre discussion.",
    "Merci pour cette information. Que souhaitez-vous explorer ensuite ?",
    "C'est un point intéressant. Pouvez-vous me donner plus de détails ?"
  ]
  return fallbacks[Math.floor(Math.random() * fallbacks.length)]
}