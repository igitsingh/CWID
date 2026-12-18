import { NextResponse } from "next/server";
import { getHeaderSearchPeople } from "@/modules/search/queries";

export async function GET() {
  const people = await getHeaderSearchPeople();
  return NextResponse.json(
    { people },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
