import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionAdmin } from "@/lib/auth";

// Public: Submit enquiry
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customerName,
      phoneNumber,
      email,
      packageId,
      packageName,
      travelDate,
      numberOfTravellers,
      message,
    } = body;

    if (!customerName || !phoneNumber) {
      return NextResponse.json(
        { error: "Customer name and phone number are required" },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        customerName: customerName.trim(),
        phoneNumber: phoneNumber.trim(),
        email: email ? email.trim() : null,
        packageId: packageId || null,
        packageName: packageName || null,
        travelDate: travelDate || null,
        numberOfTravellers: numberOfTravellers ? Number(numberOfTravellers) : 1,
        message: message ? message.trim() : null,
        status: "New",
      },
    });

    // Non-blocking admin email notification via Resend when configured
    sendEnquiryEmailAlert(enquiry).catch((err) =>
      console.warn(
        "Enquiry email alert skipped:",
        err instanceof Error ? err.message : "Unknown error"
      )
    );

    return NextResponse.json({ success: true, enquiry }, { status: 201 });
  } catch (error: any) {
    console.error("Enquiry submission error:", error);
    return NextResponse.json(
      { error: "Failed to submit enquiry" },
      { status: 500 }
    );
  }
}

// Admin: Get all enquiries
export async function GET(request: Request) {
  try {
    const admin = await getSessionAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    const where: any = {};
    if (status && status !== "All") {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { customerName: { contains: search } },
        { phoneNumber: { contains: search } },
        { packageName: { contains: search } },
      ];
    }

    const enquiries = await prisma.enquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        package: {
          select: { title: true, slug: true, coverImage: true },
        },
      },
    });

    return NextResponse.json({ enquiries });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch enquiries" },
      { status: 500 }
    );
  }
}

async function sendEnquiryEmailAlert(enquiry: {
  customerName: string;
  phoneNumber: string;
  email: string | null;
  packageName: string | null;
  travelDate: string | null;
  numberOfTravellers: number;
  message: string | null;
}) {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return;

  let toEmail = process.env.ADMIN_ALERT_EMAIL;
  if (!toEmail) {
    const setting = await prisma.websiteSetting.findUnique({
      where: { key: "contact_email" },
    });
    toEmail = setting?.value;
  }
  if (!toEmail) return;

  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Layali Kerala <onboarding@resend.dev>";

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendKey}`,
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      subject: `New Enquiry: ${enquiry.customerName}${enquiry.packageName ? ` (${enquiry.packageName})` : ""}`,
      html: `
        <h2>New Customer Enquiry - Layali Kerala</h2>
        <p><strong>Name:</strong> ${enquiry.customerName}</p>
        <p><strong>Phone:</strong> ${enquiry.phoneNumber}</p>
        <p><strong>Email:</strong> ${enquiry.email || "N/A"}</p>
        <p><strong>Package:</strong> ${enquiry.packageName || "General Enquiry"}</p>
        <p><strong>Travel Date:</strong> ${enquiry.travelDate || "Flexible"}</p>
        <p><strong>Travellers:</strong> ${enquiry.numberOfTravellers}</p>
        <p><strong>Message:</strong> ${enquiry.message || "None"}</p>
      `,
    }),
  });
}
