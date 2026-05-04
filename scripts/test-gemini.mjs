import { GoogleGenerativeAI } from "@google/generative-ai"
import { readFileSync } from "fs"

// Read API key from .env manually
const envFile = readFileSync(".env", "utf8")
const apiKeyLine = envFile.split("\n").find(l => l.startsWith("GEMINI_API_KEY"))
const apiKey = apiKeyLine?.split("=")[1]?.replace(/"/g, "").trim()

if (!apiKey || apiKey.length < 10) {
  console.error("❌ GEMINI_API_KEY is missing or too short in .env")
  process.exit(1)
}

console.log("✅ API key found, length:", apiKey.length)

const genAI = new GoogleGenerativeAI(apiKey)

console.log("📡 Listing available models...")

try {
  // List available models
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
  )

  if (!response.ok) {
    console.error("❌ API key validation failed:", response.status, response.statusText)
    console.error("❌ This API key may be invalid or expired")
    process.exit(1)
  }

  const data = await response.json()
  console.log("\n✅ Available models:")
  const models = data.models || []

  if (models.length === 0) {
    console.error("❌ No models available for this API key")
    process.exit(1)
  }

  models.forEach(m => {
    console.log(`  - ${m.name.replace('models/', '')}`)
  })

  // Find a suitable model for text generation
  const textModel = models.find(m =>
    m.supportedGenerationMethods?.includes('generateContent') &&
    (m.name.includes('gemini') || m.name.includes('pro'))
  )

  if (!textModel) {
    console.error("❌ No suitable text generation model found")
    process.exit(1)
  }

  const modelName = textModel.name.replace('models/', '')
  console.log(`\n📡 Testing with model: ${modelName}`)

  const model = genAI.getGenerativeModel({ model: modelName })
  const result = await model.generateContent(
    'Return only this JSON, no markdown: {"status":"working","message":"Gemini is connected"}'
  )

  const text = result.response.text().trim()
  console.log("✅ Gemini response:", text)

  const parsed = JSON.parse(text.replace(/```json/g,"").replace(/```/g,"").trim())
  console.log("✅ JSON parsed successfully:", parsed)
  console.log("🎉 Day 4 Gemini connection is WORKING")

} catch (error) {
  console.error("❌ Gemini API error:", error.message)
  if (error.message.includes('API_KEY_INVALID')) {
    console.error("❌ The API key in .env is INVALID")
  }
}
