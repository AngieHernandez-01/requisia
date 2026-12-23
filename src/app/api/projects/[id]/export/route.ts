import { NextResponse } from 'next/server.js';
import { resolveActor } from '../../../../../features/auth/session.ts';
import { buildMarkdownReport, buildTraceabilityCsv, parseExportStandard, projectSlug } from '../../../../../features/discovery/export.ts';
import { readProjectExportReport } from '../../../../../features/discovery/repository.ts';
import { projectIdFromRoute } from '../../../../../features/discovery/web.ts';

export const runtime = 'nodejs';

export async function GET(request: Request, context: { params: Promise<{ id?: string }> }) {
  const actor = await resolveActor();
  if (actor.status === 'unauthorized') {
    return NextResponse.json({ error: 'Inicia sesión para exportar este proyecto' }, { status: 401 });
  }
  let id: string;
  try {
    id = projectIdFromRoute((await context.params).id);
  } catch {
    return NextResponse.json({ error: 'ID de proyecto no válido' }, { status: 400 });
  }

  const format = new URL(request.url).searchParams.get('format');
  if (format !== 'md' && format !== 'csv' && format !== 'json') {
    return NextResponse.json({ error: 'Formato de exportación no válido. Usa md, csv o json.' }, { status: 400 });
  }

  try {
    const report = await readProjectExportReport(id, actor.userId);
    if (!report) {
      return NextResponse.json({ error: 'No se encontró el proyecto' }, { status: 404 });
    }

    const slug = projectSlug(report.name);
    if (format === 'json') {
      const sourceIndexById = new Map(report.sources.map((s, idx) => [s.id, idx]));
      const questionIndexById = new Map(report.questions.map((q, idx) => [q.id, idx]));
      const portable = {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        project: {
          name: report.name,
          domain: report.domain ?? 'custom',
          methodology: report.methodology ?? 'none',
          exportStandard: report.exportStandard ?? 'none',
          prioritizationMethod: report.prioritizationMethod ?? 'none',
          customPrioritization: report.customPrioritization ?? null,
          writingSyntax: report.writingSyntax ?? 'free',
          enabledTools: report.enabledTools,
          tags: report.tags ?? [],
          problem: report.problem ?? '',
          affectedPeople: report.governance?.stakeholders?.map((s) => s.name) ?? [],
          assumptions: report.assumptions ?? [],
          constraints: report.constraints ?? [],
          glossary: report.glossary ?? [],
          governance: report.governance ?? null,
        },
        sources: report.sources.map((s) => ({ title: s.title, url: s.url })),
        questions: report.questions.map((q) => ({
          prompt: q.prompt,
          answer: q.answer ?? '',
        })),
        notes: [],
        requirements: report.requirements.map((r) => ({
          statement: r.statement,
          kind: r.kind,
          ...(r.nfrCategory ? { nfrCategory: r.nfrCategory } : {}),
          ...(r.verificationMethod ? { verificationMethod: r.verificationMethod } : {}),
          lifecycleState: r.lifecycleState ?? 'draft',
          ...(r.sourceId && sourceIndexById.has(r.sourceId) ? { sourceIndex: sourceIndexById.get(r.sourceId) } : {}),
          ...(r.acceptanceCriterion ? { acceptanceCriterion: r.acceptanceCriterion } : {}),
          ...(r.priority ? { priority: r.priority } : {}),
          ...(r.priorityRationale ? { priorityRationale: r.priorityRationale } : {}),
          ...(r.priorityData ? { priorityData: r.priorityData } : {}),
          ...(r.measurements?.length ? { measurements: r.measurements } : {}),
          ...(r.checklist?.length ? { checklist: r.checklist } : {}),
          ...(r.customTables?.length ? { customTables: r.customTables } : {}),
          questionIndexes: r.questionLinks
            .map((ql) => questionIndexById.get(ql.id))
            .filter((idx): idx is number => idx !== undefined),
        })),
      };
      return new NextResponse(`${JSON.stringify(portable, null, 2)}\n`, {
        status: 200,
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'content-disposition': `attachment; filename="requisia-${slug}.json"`,
        },
      });
    }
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

    const standard = parseExportStandard(new URL(request.url).searchParams.get('standard'));
    const markdown = buildMarkdownReport(report, standard);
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
