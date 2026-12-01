import { NextResponse } from 'next/server.js';
import { buildMarkdownReport, buildTraceabilityCsv, projectSlug } from '../../../../../features/discovery/export.ts';
import { readProjectExportReport } from '../../../../../features/discovery/repository.ts';
import { projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function GET(request: Request, context: { params: Promise<{ id?: string }> }) {
  let id: string;
  try {
    id = projectIdFromRoute((await context.params).id);
  } catch {
    return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 });
  }

  const format = new URL(request.url).searchParams.get('format');
  if (format !== 'md' && format !== 'csv') {
    return NextResponse.json({ error: 'Formato de exportación no válido. Usa md o csv.' }, { status: 400 });
  }

  try {
    const report = await readProjectExportReport(id);
    if (!report) {
      return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    }

    const slug = projectSlug(report.name);
    if (format === 'csv') {
      const csv = buildTraceabilityCsv(report);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': `attachment; filename="requisia-${slug}-rtm.csv"`,
        },
      });
    }

    const markdown = buildMarkdownReport(report);
    return new NextResponse(markdown, {
      status: 200,
      headers: {
        'content-type': 'text/markdown; charset=utf-8',
        'content-disposition': `attachment; filename="requisia-${slug}.md"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'No se pudo generar la exportación del proyecto' }, { status: 503 });
  }
}
