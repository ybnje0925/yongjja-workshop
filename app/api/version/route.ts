import { NextResponse } from 'next/server';
import build from '../../../data/build-version.json';

export const dynamic = 'force-dynamic';
export function GET() {
  return NextResponse.json(build, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
}
