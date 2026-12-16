import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createRun } from '../api/client'

const MODEL_OPTIONS = [
  { value: 'anthropic/claude-sonnet-4-6', label: 'Claude Sonnet' },
  { value: 'gemini/gemini-3.5-flash', label: 'Gemini 3.5 Flash' },
  { value: 'openai/gpt-4o-mini', label: 'GPT-4o Mini' },
]

export default function Playground() {
  const [prompt, setPrompt] = useState('')
  const [model, setModel] = useState(MODEL_OPTIONS[0].value)
  const [maxTokens, setMaxTokens] = useState(1024)
  const [systemPrompt, setSystemPrompt] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await createRun({
        prompt,
        model,
        max_tokens: maxTokens,
        system_prompt: systemPrompt.trim() || null,
      })
      setResult(response)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900">Playground</h1>
        <p className="text-sm text-gray-500 mt-1">
          Run a prompt against a configured model.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-5">
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-gray-700 mb-2">
              Prompt
            </label>
            <textarea
              id="prompt"
              required
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              rows={8}
              placeholder="Enter a prompt..."
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm
                         text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="system-prompt" className="block text-sm font-medium text-gray-700 mb-2">
              System prompt <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <textarea
              id="system-prompt"
              value={systemPrompt}
              onChange={(event) => setSystemPrompt(event.target.value)}
              rows={3}
              placeholder="Set model behavior..."
              className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm
                         text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <aside className="space-y-5 lg:border-l lg:border-gray-200 lg:pl-6">
          <div>
            <label htmlFor="model" className="block text-sm font-medium text-gray-700 mb-2">
              Model
            </label>
            <select
              id="model"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm
                         text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {MODEL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="max-tokens" className="text-sm font-medium text-gray-700">
                Max tokens
              </label>
              <span className="text-sm font-mono text-gray-500">{maxTokens}</span>
            </div>
            <input
              id="max-tokens"
              type="range"
              min="1"
              max="8192"
              step="1"
              value={maxTokens}
              onChange={(event) => setMaxTokens(Number(event.target.value))}
              className="w-full accent-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white
                       hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50
                       transition-colors"
          >
            {loading ? 'Running...' : 'Run prompt'}
          </button>
        </aside>
      </form>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Result
              </span>
              <span className="inline-flex items-center rounded bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-800">
                {result.model.split('/')[1]}
              </span>
            </div>
            <Link
              to={`/runs/${result.id}`}
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              View run #{result.id} →
            </Link>
          </div>
          <p className="whitespace-pre-wrap text-sm text-gray-800">{result.text}</p>
          <div className="mt-4 flex flex-wrap gap-4 border-t border-gray-100 pt-3 text-xs text-gray-500">
            <span>{result.latency_ms.toFixed(0)}ms</span>
            <span>{result.output_tokens} output tokens</span>
            <span>${result.cost_usd.toFixed(6)}</span>
          </div>
        </div>
      )}
    </div>
  )
}
