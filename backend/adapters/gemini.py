import time

import litellm
from litellm import APIError, AuthenticationError, RateLimitError

from .base import BaseLLMAdapter, CompletionResult


class GeminiAdapter(BaseLLMAdapter):
    DEFAULT_MODEL = "gemini/gemini-3.5-flash"

    async def complete(
        self,
        prompt: str,
        model: str = DEFAULT_MODEL,
        max_tokens: int = 1024,
        temperature: float = 0.7,
        api_key: str | None = None,
        system_prompt: str | None = None,
    ) -> CompletionResult:

        context_window = self.CONTEXT_WINDOWS.get(model, 1000000)

        try:
            start = time.perf_counter()

            response = await litellm.acompletion(
                model=model,
                messages=[
                    *([{"role": "system", "content": system_prompt}] if system_prompt else []),
                    {"role": "user", "content": prompt},
                ],
                max_tokens=max_tokens,
                temperature=temperature,
                api_key=api_key or None,
            )

            latency_ms = (time.perf_counter() - start) * 1000

        except AuthenticationError:
            raise ValueError("Invalid Gemini API key. Check your .env file.")
        except RateLimitError:
            raise RuntimeError(f"Rate limit hit for model {model}. Back off and retry.")
        except APIError as e:
            raise RuntimeError(f"Gemini API error: {e!s}")

        text = response.choices[0].message.content
        input_tokens = response.usage.prompt_tokens
        output_tokens = response.usage.completion_tokens
        cost_usd = litellm.completion_cost(completion_response=response) or 0.0

        was_truncated = output_tokens >= max_tokens
        context_used_pct = round(
            (input_tokens + output_tokens) / context_window * 100, 2
        )

        return CompletionResult(
            text=text,
            model=model,
            latency_ms=round(latency_ms, 2),
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            cost_usd=round(cost_usd, 6),
            max_tokens_requested=max_tokens,
            context_used_pct=context_used_pct,
            was_truncated=was_truncated,
        )
