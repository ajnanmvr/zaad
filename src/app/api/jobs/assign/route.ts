import connect from "@/db/mongo";
import { requirePermission } from "@/auth/guards";
import { NextRequest } from "next/server";
import { assignJobToRecords } from "@/services/jobService";
import { getServiceErrorMessage, getServiceErrorStatus } from "@/services/serviceError";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    await connect();
    const principal = await requirePermission(request, "payments.update.transactions");
    const data = await assignJobToRecords(await request.json(), principal);
    return Response.json({ message: "Job ID assigned", ...data }, { status: 200 });
  } catch (error) {
    return Response.json(
      { error: getServiceErrorMessage(error, "Failed to assign Job ID") },
      { status: getServiceErrorStatus(error) },
    );
  }
}
