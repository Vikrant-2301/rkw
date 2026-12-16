import { NextRequest, NextResponse } from 'next/server';
import { getOrdersCollection } from '@/lib/mongodb';
import { requireAdmin } from '@/lib/adminAuth';
import { sendOrderStatusEmail } from '@/lib/email';

const ALLOWED_STATUSES = new Set([
  'pending_confirmation',
  'confirmed',
  'out_for_delivery',
  'delivered',
  'cancelled',
]);

function maskPhone(phone: string): string {
  const digits = String(phone || '').replace(/[^0-9]/g, '');
  if (digits.length < 4) return '******';
  return `******${digits.slice(-4)}`;
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const { status, adminNotes } = body;

    if (status && !ALLOWED_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Invalid order status' }, { status: 400 });
    }

    const ordersCol = await getOrdersCollection();
    const existingOrder = await ordersCol.findOne({ orderId: id });
    if (!existingOrder) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };

    if (status) updateFields.status = status;
    if (typeof adminNotes === 'string') updateFields.adminNotes = adminNotes;

    await ordersCol.updateOne({ orderId: id }, { $set: updateFields });

    let statusEmailSent = false;
    if (status && status !== existingOrder.status && existingOrder.email) {
      const emailResult = await sendOrderStatusEmail({
        orderId: existingOrder.orderId,
        customerName: existingOrder.customerName,
        email: existingOrder.email,
        newStatus: status,
        total: Number(existingOrder.total) || 0,
      });
      statusEmailSent = emailResult.sent;
    }

    return NextResponse.json({ success: true, updated: updateFields, statusEmailSent });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const ordersCol = await getOrdersCollection();
    const order = await ordersCol.findOne({ orderId: id });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Return only safe public tracking fields (avoid exposing raw email, notes, or full phone)
    return NextResponse.json({
      success: true,
      order: {
        orderId: order.orderId,
        customerName: order.customerName,
        phone: maskPhone(order.phone),
        address: order.city ? `${order.city}, ${order.state || ''}` : 'Delhi NCR',
        city: order.city,
        state: order.state,
        pincode: order.pincode,
        items: order.items,
        total: order.total,
        status: order.status,
        dateFormatted: order.dateFormatted,
        createdAt: order.createdAt,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
