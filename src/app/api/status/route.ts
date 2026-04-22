import { NextResponse } from "next/server";

export async function GET(): Promise<NextResponse> {
  try {
    const response = await fetch("https://status.nixtla.io/api/v2/status.json", {
      next: { revalidate: 3600 }, // 1 hour
    });

    if (!response.ok) {
      return NextResponse.json(
        { status: { indicator: "major", description: "Status Unavailable" } },
        { status: 200 }
      );
    }

    const data = await response.json();
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch API status:", error);
    return NextResponse.json(
      { status: { indicator: "major", description: "Status Unavailable" } },
      { status: 200 }
    );
  }
}
