import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ number: string }> }
) {
  const { number } = await context.params;
  if (number !== "853933") {
    return NextResponse.json(
      { error: `Счёт по заявке № ${number} не найден.` },
      { status: 404 }
    );
  }

  const pdfPath = path.join(
    process.cwd(),
    "public",
    "materials",
    "invoice-demo.pdf"
  );

  try {
    const fileBuffer = await readFile(pdfPath);
    const inline = request.nextUrl.searchParams.get("disposition") === "inline";
    const disposition = inline
      ? 'inline; filename="invoice-DEMO-853933.pdf"'
      : 'attachment; filename="invoice-DEMO-853933.pdf"';

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": disposition,
        "Content-Length": String(fileBuffer.byteLength),
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Не удалось прочитать файл учебного счёта на сервере. Повторите попытку позже.",
      },
      { status: 500 }
    );
  }
}
