import { NextRequest, NextResponse } from 'next/server';
import { getOrdersCollection } from '@/lib/mongodb';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function POST(req: NextRequest) {
  try {
    const { phone, email } = await req.json();
    const cleanPhone = String(phone || '').replace(/[^0-9]/g, '').slice(-10);
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (cleanPhone.length !== 10 || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'Please enter both your 10-digit mobile number and matching email address.' },
        { status: 400 }
      );
    }

    const ordersCol = await getOrdersCollection();
    // Match exact email (case-insensitive) and phone ending with the 10 digits
    const matchingOrders = await ordersCol
      .find({
        email: { $regex: `^${escapeRegex(cleanEmail)}$`, $options: 'i' },
      })
      .sort({ createdAt: -1 })
      .limit(50)
      .toArray();

    const filtered = matchingOrders
      .filter(o => String(o.phone || '').replace(/[^0-9]/g, '').slice(-10) === cleanPhone)
      .slice(0, 20)
      .map(o => ({
        orderId: o.orderId,
        customerName: o.customerName,
        city: o.city,
        state: o.state,
        pincode: o.pincode,
        items: o.items || [],
        subtotal: o.subtotal,
        discount: o.discount || 0,
        shippingFee: o.shippingFee || 0,
        total: o.total,
        status: o.status,
        dateFormatted: o.dateFormatted,
        createdAt: o.createdAt,
      }));

    return NextResponse.json({ success: true, orders: filtered });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Order lookup error:', message);
    return NextResponse.json({ error: 'Unable to look up orders right now.' }, { status: 500 });
  }
}
