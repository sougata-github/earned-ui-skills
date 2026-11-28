import type { Provider } from "./provider-icons"

// The catalog the picker browses: ten providers and their models, as a
// real chat app lists them. Every model here offers the three thinking
// levels: the film is about the control, not one catalog's rules.

export const PROVIDERS: { id: Provider; name: string }[] = [
  { id: "openai", name: "OpenAI" },
  { id: "anthropic", name: "Anthropic" },
  { id: "google", name: "Google" },
  { id: "xai", name: "xAI" },
  { id: "meta", name: "Meta" },
  { id: "moonshot", name: "Moonshot" },
  { id: "alibaba", name: "Alibaba" },
  { id: "deepseek", name: "DeepSeek" },
  { id: "zai", name: "Z.ai" },
  { id: "mistral", name: "Mistral" },
]

export type Model = {
  id: string
  name: string
  provider: Provider
  reasoning: boolean
  description: string
}

export const MODELS: Model[] = [
  {
    id: "gpt-6.2-astra",
    name: "GPT-6.2 Astra",
    provider: "openai",
    reasoning: false,
    description: "Handles demanding coding and document work.",
  },
  {
    id: "gpt-6.2-sol",
    name: "GPT-6.2 Sol",
    provider: "openai",
    reasoning: false,
    description: "Reasons across text, images, and multistep tool workflows.",
  },
  {
    id: "gpt-6.1-terra",
    name: "GPT-6.1 Terra",
    provider: "openai",
    reasoning: false,
    description: "Cheaper GPT-6.1 for vision, computer use, and writing.",
  },
  {
    id: "gpt-6-luna",
    name: "GPT-6 Luna",
    provider: "openai",
    reasoning: false,
    description: "Efficient GPT-6 for focused, high-volume, low-cost tasks.",
  },
  {
    id: "claude-fable-5-2",
    name: "Claude Fable 5.2",
    provider: "anthropic",
    reasoning: false,
    description: "Newest Fable for agentic coding, knowledge work, research.",
  },
  {
    id: "claude-opus-5-5",
    name: "Claude Opus 5.5",
    provider: "anthropic",
    reasoning: false,
    description: "Big step up from Opus 5 for agentic coding and long tasks.",
  },
  {
    id: "claude-haiku-5-5",
    name: "Claude Haiku 5.5",
    provider: "anthropic",
    reasoning: true,
    description: "Low-cost Haiku with adjustable reasoning for everyday tasks.",
  },
  {
    id: "claude-sonnet-5-5",
    name: "Claude Sonnet 5.5",
    provider: "anthropic",
    reasoning: true,
    description: "Step up from Sonnet 5 for everyday coding and clear writing.",
  },
  {
    id: "gemini-4-neon",
    name: "Gemini 4 Neon",
    provider: "google",
    reasoning: false,
    description: "Low-latency, high-quality reasoning for coding and agents.",
  },
  {
    id: "gemini-4-hydrogen",
    name: "Gemini 4 Hydrogen",
    provider: "google",
    reasoning: false,
    description: "Fast multimodal reasoning for coding and agents.",
  },
  {
    id: "gemini-4-carbon",
    name: "Gemini 4 Carbon",
    provider: "google",
    reasoning: false,
    description: "Deep reasoning for large codebases, long agent runs and security work.",
  },
  {
    id: "gemini-4-argon",
    name: "Gemini 4 Argon",
    provider: "google",
    reasoning: false,
    description: "Multimodal reasoning for documents and agents.",
  },
  {
    id: "grok-4-7",
    name: "Grok 4.7",
    provider: "xai",
    reasoning: true,
    description: "Multi-hour coding and knowledge work with self-checking.",
  },
  {
    id: "grok-4-6",
    name: "Grok 4.6",
    provider: "xai",
    reasoning: true,
    description: "Builds on 4.5 for long-running agents and richer visual work.",
  },
  {
    id: "grok-4-5",
    name: "Grok 4.5",
    provider: "xai",
    reasoning: true,
    description: "xAI's smartest Grok for frontier coding, knowledge work, and STEM.",
  },
  {
    id: "muse-wonder-1.0",
    name: "Muse Wonder",
    provider: "meta",
    reasoning: true,
    description: "Meta's frontier model for coding, long-running agents, and computer use.",
  },
  {
    id: "muse-ember",
    name: "Muse Ember",
    provider: "meta",
    reasoning: true,
    description: "Meta's multimodal model for chat, reasoning, and agents.",
  },
  {
    id: "muse-spark-1.2",
    name: "Muse Spark 1.2",
    provider: "meta",
    reasoning: true,
    description: "Meta's coding-focused model for agentic work across a 1M context.",
  },
  {
    id: "kimi-k3.1-pro",
    name: "Kimi K3.1 Pro",
    provider: "moonshot",
    reasoning: true,
    description: "Moonshot's frontier model for reasoning, coding, and agents.",
  },
  {
    id: "kimi-k3",
    name: "Kimi K3",
    provider: "moonshot",
    reasoning: true,
    description: "Moonshot's flagship for long-horizon coding and multimodal reasoning across a 1M context.",
  },
  {
    id: "deepseek-v4.1-flash-1017",
    name: "DeepSeek V4.1 Flash",
    provider: "deepseek",
    reasoning: true,
    description: "Fast multimodal reasoning and tool calling at a 1M context.",
  },
  {
    id: "deepseek-v4-pro-0813",
    name: "DeepSeek V4 Pro",
    provider: "deepseek",
    reasoning: true,
    description: "Agentic coding, formal math, and long-horizon workflows.",
  },
  {
    id: "glm-5.3",
    name: "GLM-5.3",
    provider: "zai",
    reasoning: true,
    description: "GLM tuned for complex software engineering and agents.",
  },
  {
    id: "glm-5.3-flash",
    name: "GLM-5.3 Flash",
    provider: "zai",
    reasoning: true,
    description: "Fast multimodal GLM for visual coding across a 1M context.",
  },
  {
    id: "glm-5.3-flashx",
    name: "GLM-5.3 FlashX",
    provider: "zai",
    reasoning: true,
    description: "High-speed GLM for visual coding and tool use.",
  },
  {
    id: "mistral-large-4",
    name: "Mistral Large 4",
    provider: "mistral",
    reasoning: true,
    description: "Leading open-weight multimodal model for finance and vision.",
  },
  {
    id: "qwen4-max",
    name: "Qwen 4 Max",
    provider: "alibaba",
    reasoning: true,
    description: "Newest Qwen flagship for coding, agents, and knowledge work.",
  },
  {
    id: "qwen3-8-omni-flash",
    name: "Qwen 3.8 Omni Flash",
    provider: "alibaba",
    reasoning: true,
    description: "Omni Qwen for coding, knowledge work, and visual analysis.",
  },
  {
    id: "qwen3-8-flash",
    name: "Qwen 3.8 Flash",
    provider: "alibaba",
    reasoning: true,
    description: "Fast, low-cost multimodal Qwen for coding and agents.",
  },
]
