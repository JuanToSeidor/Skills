import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await fetch('https://crestone-help.seidoranalytics.com/api/connections.json', {
      next: { revalidate: 3600 } // cache for 1 hour
    });
    
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    
    const data = await res.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error in connections API proxy:', error);
    return NextResponse.json({ error: 'Failed to fetch connections' }, { status: 500 });
  }
}
