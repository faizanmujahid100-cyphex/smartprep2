import { GoogleGenerativeAI } from "@google/generative-ai"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "")

export const geminiModel = genAI.getGenerativeModel({
  model: "gemini-1.5-flash",
})

export function getGeminiModel() {
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY ?? "").getGenerativeModel({
    model: "gemini-1.5-flash",
  })
}

export default genAI
