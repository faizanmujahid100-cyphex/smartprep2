import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/prisma"
import { jsPDF } from "jspdf"

type QuestionOption = { optionText: string; isCorrect: boolean; sequence: number }

type EditorQuestion = {
  id: string
  text: string
  type: "MCQ" | "SHORT_ANSWER" | "LONG_ANSWER"
  marks: number
  options: QuestionOption[]
  correctAnswer: string
}

type PaperDetails = {
  title: string
  subjectName: string
  totalMarks: number
  durationMinutes: number
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session || !["TEACHER", "ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const { questions, paperDetails } = body as {
      questions: EditorQuestion[]
      paperDetails: PaperDetails
    }

    if (!questions || questions.length === 0) {
      return NextResponse.json({ error: "No questions provided" }, { status: 400 })
    }

    const { title, subjectName, durationMinutes } = paperDetails
    const actualTotalMarks = questions.reduce((s, q) => s + (q.marks || 1), 0)

    const mcqQuestions = questions.filter(q => q.type === "MCQ")
    const shortQuestions = questions.filter(q => q.type === "SHORT_ANSWER")
    const longQuestions = questions.filter(q => q.type === "LONG_ANSWER")

    const pageWidth = 210
    const pageHeight = 297
    const margin = 20
    const contentWidth = pageWidth - margin * 2

    // ── Question Paper PDF ──────────────────────────────────────────────────
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
    let y = margin

    const addPage = (space: number) => {
      if (y + space > pageHeight - 20) { doc.addPage(); y = margin }
    }

    // Header
    doc.setFontSize(10); doc.setTextColor(80); doc.setFont("helvetica", "normal")
    doc.text("Govt. Islamia Graduate College, Civil Lines, Lahore", pageWidth / 2, y, { align: "center" }); y += 6
    doc.setFontSize(15); doc.setFont("helvetica", "bold"); doc.setTextColor(0)
    doc.text(title, pageWidth / 2, y, { align: "center" }); y += 7
    doc.setFontSize(11)
    doc.text(`Subject: ${subjectName ?? ""}`, pageWidth / 2, y, { align: "center" }); y += 6
    doc.setFontSize(9); doc.setFont("helvetica", "normal"); doc.setTextColor(60)
    doc.text(`Total Marks: ${actualTotalMarks}   |   Duration: ${durationMinutes} minutes   |   Date: ___________`, pageWidth / 2, y, { align: "center" }); y += 5
    doc.text("Student Name: _________________________   Roll No: ___________", pageWidth / 2, y, { align: "center" }); y += 7
    doc.setDrawColor(0, 0, 180); doc.setLineWidth(0.8)
    doc.line(margin, y, pageWidth - margin, y); y += 7
    doc.setFontSize(9); doc.setFont("helvetica", "italic"); doc.setTextColor(80)
    doc.text("CONFIDENTIAL — For Examination Use Only", pageWidth / 2, y, { align: "center" }); y += 10

    const sectionHeader = (label: string, sub: string) => {
      addPage(15)
      doc.setFontSize(12); doc.setFont("helvetica", "bold"); doc.setTextColor(0)
      doc.text(label, margin, y); y += 5
      doc.setFontSize(9); doc.setFont("helvetica", "italic"); doc.setTextColor(80)
      doc.text(sub, margin, y)
      doc.setTextColor(0); doc.setFont("helvetica", "normal"); y += 8
    }

    // Section A — MCQ
    if (mcqQuestions.length > 0) {
      sectionHeader(
        "SECTION A — Multiple Choice Questions",
        `Each question carries ${mcqQuestions[0].marks} mark(s). Circle the correct option.`
      )
      const labels = ["(a)", "(b)", "(c)", "(d)"]
      mcqQuestions.forEach((q, i) => {
        addPage(28)
        doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(0)
        const lines = doc.splitTextToSize(`A${i + 1}. ${q.text}`, contentWidth)
        doc.text(lines, margin, y); y += lines.length * 5 + 1
        doc.setFont("helvetica", "normal")
        ;(q.options || []).forEach((opt, oi) => {
          addPage(6)
          const txt = `      ${labels[oi] ?? `(${oi + 1})`}  ${opt.optionText}`
          const ol = doc.splitTextToSize(txt, contentWidth - 8)
          doc.text(ol, margin, y); y += ol.length * 5
        })
        y += 5
      })
    }

    // Section B — Short Answer
    if (shortQuestions.length > 0) {
      sectionHeader(
        "SECTION B — Short Answer Questions",
        `Each question carries ${shortQuestions[0].marks} marks. Write concise answers.`
      )
      shortQuestions.forEach((q, i) => {
        addPage(12)
        doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(0)
        const lines = doc.splitTextToSize(`B${i + 1}. ${q.text}`, contentWidth)
        doc.text(lines, margin, y); y += lines.length * 5 + 8
        doc.setFont("helvetica", "normal")
      })
    }

    // Section C — Long Answer
    if (longQuestions.length > 0) {
      sectionHeader(
        "SECTION C — Long Answer Questions",
        `Each question carries ${longQuestions[0].marks} marks. Write detailed answers.`
      )
      longQuestions.forEach((q, i) => {
        addPage(12)
        doc.setFontSize(10); doc.setFont("helvetica", "bold"); doc.setTextColor(0)
        const lines = doc.splitTextToSize(`C${i + 1}. ${q.text}`, contentWidth)
        doc.text(lines, margin, y); y += lines.length * 5 + 8
        doc.setFont("helvetica", "normal")
      })
    }

    const totalPages = doc.getNumberOfPages()
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i); doc.setFontSize(8); doc.setTextColor(150)
      doc.text(
        `Confidential — For Examination Use Only | Page ${i} of ${totalPages} | Generated by SmartPrep`,
        pageWidth / 2, pageHeight - 8, { align: "center" }
      )
    }

    const questionPaperBase64 = doc.output("datauristring")

    // ── Answer Key PDF ──────────────────────────────────────────────────────
    const ak = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
    let ay = margin

    const akPage = (space: number) => {
      if (ay + space > pageHeight - 20) { ak.addPage(); ay = margin }
    }

    ak.setFontSize(14); ak.setFont("helvetica", "bold"); ak.setTextColor(180, 0, 0)
    ak.text("ANSWER KEY — STRICTLY CONFIDENTIAL", pageWidth / 2, ay, { align: "center" }); ay += 7
    ak.setFontSize(11); ak.setTextColor(0)
    ak.text(`${title} | ${subjectName ?? ""}`, pageWidth / 2, ay, { align: "center" }); ay += 5
    ak.setFontSize(9); ak.setTextColor(80); ak.setFont("helvetica", "normal")
    ak.text(`Generated: ${new Date().toLocaleString()} | Do not share with students`, pageWidth / 2, ay, { align: "center" }); ay += 5
    ak.setDrawColor(180, 0, 0); ak.setLineWidth(0.8)
    ak.line(margin, ay, pageWidth - margin, ay); ay += 8

    if (mcqQuestions.length > 0) {
      ak.setFontSize(11); ak.setFont("helvetica", "bold"); ak.setTextColor(0)
      ak.text("SECTION A — MCQ Answers", margin, ay); ay += 8
      const labels = ["(a)", "(b)", "(c)", "(d)"]
      mcqQuestions.forEach((q, i) => {
        akPage(20)
        ak.setFontSize(10); ak.setFont("helvetica", "bold"); ak.setTextColor(0)
        const lines = ak.splitTextToSize(`A${i + 1}. ${q.text}`, contentWidth)
        ak.text(lines, margin, ay); ay += lines.length * 5 + 1
        ak.setFont("helvetica", "normal")
        ;(q.options || []).forEach((opt, oi) => {
          akPage(6)
          if (opt.isCorrect) { ak.setTextColor(0, 150, 0); ak.setFont("helvetica", "bold") }
          else { ak.setTextColor(100); ak.setFont("helvetica", "normal") }
          const txt = `      ${labels[oi]}  ${opt.optionText}${opt.isCorrect ? "  ✓ CORRECT" : ""}`
          const ol = ak.splitTextToSize(txt, contentWidth - 8)
          ak.text(ol, margin, ay); ay += ol.length * 5
        })
        ay += 5
      })
    }

    if (shortQuestions.length > 0) {
      akPage(15)
      ak.setFontSize(11); ak.setFont("helvetica", "bold"); ak.setTextColor(0)
      ak.text("SECTION B — Short Answer Key Points", margin, ay); ay += 8
      shortQuestions.forEach((q, i) => {
        akPage(15)
        ak.setFontSize(10); ak.setFont("helvetica", "bold"); ak.setTextColor(0)
        const lines = ak.splitTextToSize(`B${i + 1}. ${q.text}`, contentWidth)
        ak.text(lines, margin, ay); ay += lines.length * 5 + 1
        ak.setFont("helvetica", "italic"); ak.setTextColor(0, 120, 0)
        const ans = ak.splitTextToSize(`Answer: ${q.correctAnswer || "Refer to course material"}`, contentWidth - 5)
        ak.text(ans, margin + 5, ay); ay += ans.length * 5 + 6
      })
    }

    if (longQuestions.length > 0) {
      akPage(15)
      ak.setFontSize(11); ak.setFont("helvetica", "bold"); ak.setTextColor(0)
      ak.text("SECTION C — Long Answer Key Points", margin, ay); ay += 8
      longQuestions.forEach((q, i) => {
        akPage(15)
        ak.setFontSize(10); ak.setFont("helvetica", "bold"); ak.setTextColor(0)
        const lines = ak.splitTextToSize(`C${i + 1}. ${q.text}`, contentWidth)
        ak.text(lines, margin, ay); ay += lines.length * 5 + 1
        ak.setFont("helvetica", "italic"); ak.setTextColor(0, 120, 0)
        const ans = ak.splitTextToSize(`Answer: ${q.correctAnswer || "Refer to course material"}`, contentWidth - 5)
        ak.text(ans, margin + 5, ay); ay += ans.length * 5 + 6
      })
    }

    const akPages = ak.getNumberOfPages()
    for (let i = 1; i <= akPages; i++) {
      ak.setPage(i); ak.setFontSize(8); ak.setTextColor(180, 0, 0)
      ak.text(`STRICTLY CONFIDENTIAL — Answer Key | Page ${i} of ${akPages}`, pageWidth / 2, pageHeight - 8, { align: "center" })
    }

    const answerKeyBase64 = ak.output("datauristring")

    // ── Delete paper from DB (it's in the downloaded PDFs now) ─────────────
    try {
      await prisma.questionPaperItem.deleteMany({ where: { paperId: id } })
      await prisma.questionPaper.delete({ where: { id } })
    } catch (deleteErr) {
      console.error("Paper delete error (non-critical):", deleteErr)
    }

    const safeTitle = title.replace(/[^a-z0-9]/gi, "_").toLowerCase()
    const filename = `${safeTitle}_${Date.now()}.pdf`

    return NextResponse.json({
      success: true,
      questionPaperBase64,
      answerKeyBase64,
      filename,
      totalQuestions: questions.length,
      totalMarks: actualTotalMarks,
    })
  } catch (error) {
    console.error("PDF generation error:", error)
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 })
  }
}
