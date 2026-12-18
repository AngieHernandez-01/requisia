import { NextResponse } from 'next/server.js';
import { parseProfileNameInput } from '../../../../features/auth/crypto.ts';
import { getCurrentUser, updateUserName } from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Inicia sesión para actualizar tu perfil' }, { status: 401 });
  }
  let input: ReturnType<typeof parseProfileNameInput>;
  try {
    input = parseProfileNameInput(await request.json());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof SyntaxError ? 'El cuerpo de la solicitud no contiene JSON válido' : error instanceof Error ? error.message : 'Nombre no válido' },
      { status: 400 },
    );
  }
  try {
    const updated = await updateUserName(user.id, input.name);
    if (!updated) {
      return NextResponse.json({ error: 'No se encontró la cuenta' }, { status: 404 });
    }
    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: 'No se pudo actualizar tu nombre' }, { status: 503 });
  }
}
