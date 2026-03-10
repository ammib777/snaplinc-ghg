import Anthropic from '@anthropic-ai/sdk'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getAllFactors } from '@/lib/emission-factors'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

interface RawRow {
  [key: string]: string | number
}

export async function POST(request: NextRequest) {
  try {
    const { rows }: { rows: RawRow[] } = await request.json()

    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: 'No rows provided' }, { status: 400 })
    }

    const factors = getAllFactors()
    const factorSummary = factors
      .filter((f) => f.scope !== null)
      .map((f) => `${f.id} | ${f.name} | scope:${f.scope} | ${f.unit} | ${f.source}`)
      .join('\n')

    const systemPrompt = `You are an expert GHG Protocol carbon accounting analyst. Your job is to classify raw activity data rows from corporate clients and map each row to the single most appropriate emission factor ID from the curated factor library below.

CRITICAL RULES:
1. You ONLY assign factor IDs from the provided factor library. NEVER invent factor IDs or values.
2. Emission calculations are performed deterministically by the application using the factor values. You never calculate emissions.
3. Be conservative - if uncertain between factors, pick the more conservative (higher-emitting) option.
4. Assign scope and category per GHG Protocol Corporate Standard.
5. Return valid JSON only.

FACTOR LIBRARY (id | name | scope | unit | source):
${factorSummary}

For each input row, return a JSON object with:
- row_index: number (0-based index)
- description: string (cleaned description of the activity)
- suggested_factor_id: string (exact ID from library above)
- suggested_factor_name: string
- scope: 1, 2, or 3
- category: string (GHG Protocol category)
- subcategory: string
- quantity: number (extracted or estimated from row)
- unit: string (unit of the quantity)
- confidence: number 0.0-1.0
- reasoning: string (1-2 sentences explaining factor choice)
- needs_review: boolean (true if confidence < 0.7 or ambiguous)`

    const userContent = `Classify these activity data rows:\n\n${JSON.stringify(rows, null, 2)}`

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: userContent,
        },
      ],
    })

    const content = message.content[0]
    if (content.type !== 'text') {
      throw new Error('Unexpected response type')
    }

    // Extract JSON from response
    let text = content.text.trim()
    const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/)
    if (jsonMatch) {
      text = jsonMatch[1]
    } else if (text.startsWith('[') || text.startsWith('{')) {
      // already JSON
    } else {
      const startIdx = text.indexOf('[')
      if (startIdx !== -1) text = text.slice(startIdx)
    }

    const results = JSON.parse(text)
    const classifications = Array.isArray(results) ? results : [results]

    return NextResponse.json({ classifications })
  } catch (err) {
    console.error('Classification error:', err)
    return NextResponse.json(
      { error: 'Classification failed', details: String(err) },
      { status: 500 }
    )
  }
}
