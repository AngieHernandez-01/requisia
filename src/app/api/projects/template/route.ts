import { NextResponse } from 'next/server.js';
import { buildAiProjectTemplate } from '../../../../features/discovery/project-transfer.ts';

export const runtime = 'nodejs';

export function GET() {
  const json = `${JSON.stringify(buildAiProjectTemplate(), null, 2)}\n`;
  return new NextResponse(json, {
    status: 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'content-disposition': 'attachment; filename="requisia-plantilla-ia.json"',
      'cache-control': 'no-store',
    },
  });
}
