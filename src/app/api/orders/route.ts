import { NextRequest, NextResponse } from 'next/server';
import { getOrdersCollection, getProductsCollection, getCouponsCollection } from '@/lib/mongodb';
import { syncOrderToGoogleSheet } from '@/lib/googleSheet';
import { sendOrderEmails } from '@/lib/email';
import { requireAdmin } from '@/lib/adminAuth';
import { PRODUCTS } from '@/data/products';
import { Product } from '@/types';

const FREE_SHIPPING_THRESHOLD = 799;
const STANDARD_SHIPPING_FEE = 100;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customerName,
      phone,
      email,
      address,
      city = 'Delhi',
      state = 'Delhi',
      pincode = '110034',
      items = [],
      paymentMethod = 'Pay on Delivery / Call Confirmation',
      couponCode = '',
      notes = '',
    } = body;

    if (!customerName || !phone || !address || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Missing required customer details or cart items' },
        { status: 400 }
      );
    }

    const cleanEmail = String(email || '').trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address to receive your order confirmation.' },
        { status: 400 }
      );
    }

    const cleanPhone = String(phone).replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit mobile number' },
        { status: 400 }
      );
    }

    // Load authoritative product catalog from MongoDB (with static fallback)
    let catalog: Product[] = PRODUCTS;
    try {
      const productsCol = await getProductsCollection();
      const dbProducts = (await productsCol.find({}).toArray()) as unknown as Product[];
      if (Array.isArray(dbProducts) && dbProducts.length > 0) {
        catalog = dbProducts;
      }
    } catch (err) {
      console.warn('Could not fetch products from DB during order validation, using fallback:', err);
    }

    // Recompute items, prices, stock, and subtotal strictly on the server
    const verifiedItems: Array<{
      id: string;
      name: string;
      size: string;
      quantity: number;
      price: number;
      image?: string;
    }> = [];

    let serverSubtotal = 0;

    for (const reqItem of items) {
      const productId = String(reqItem?.id || '').trim();
      const size = String(reqItem?.size || '').trim();
      const qty = Math.floor(Number(reqItem?.quantity));

      if (!productId || !Number.isFinite(qty) || qty < 1 || qty > 100) {
        return NextResponse.json(
          { error: 'Invalid item or quantity in cart.' },
          { status: 400 }
        );
      }

      const product = catalog.find(p => p.id === productId);
      if (!product) {
        return NextResponse.json(
          { error: `Product not found in catalog.` },
          { status: 400 }
        );
      }

      if (product.inStock === false) {
        return NextResponse.json(
          { error: `${product.name} is currently out of stock.` },
          { status: 400 }
        );
      }

      const volume = (product.volumes || []).find(v => v.size === size) || product.volumes?.[0];
      if (!volume) {
        return NextResponse.json(
          { error: `Selected size for ${product.name} is unavailable.` },
          { status: 400 }
        );
      }

      if (volume.inStock === false) {
        return NextResponse.json(
          { error: `${product.name} (${volume.size}) is currently out of stock.` },
          { status: 400 }
        );
      }

      const unitPrice = Number(volume.price);
      serverSubtotal += unitPrice * qty;

      verifiedItems.push({
        id: product.id,
        name: product.name,
        size: volume.size,
        quantity: qty,
        price: unitPrice,
        image: product.image,
      });
    }

    // Validate coupon strictly on the server against admin-controlled MongoDB coupons
    const cleanCouponCode = String(couponCode || '').trim().toUpperCase();
    let serverDiscount = 0;

    if (cleanCouponCode) {
      const couponsCol = await getCouponsCollection();
      const coupon = await couponsCol.findOne({ code: cleanCouponCode });

      if (!coupon || !coupon.isActive) {
        return NextResponse.json(
          { error: 'The applied coupon code is invalid or inactive.' },
          { status: 400 }
        );
      }

      if (coupon.expiryDate) {
        const expDate = new Date(coupon.expiryDate);
        expDate.setHours(23, 59, 59, 999);
        if (new Date() > expDate) {
          return NextResponse.json(
            { error: 'The applied coupon code has expired.' },
            { status: 400 }
          );
        }
      }

      if (coupon.usageLimit && typeof coupon.usageLimit === 'number') {
        if ((coupon.usageCount || 0) >= coupon.usageLimit) {
          return NextResponse.json(
            { error: 'The applied coupon has reached its usage limit.' },
            { status: 400 }
          );
        }
      }

      if (coupon.minOrderValue && serverSubtotal < Number(coupon.minOrderValue)) {
        return NextResponse.json(
          { error: `Minimum order of ₹${coupon.minOrderValue} required for coupon ${cleanCouponCode}.` },
          { status: 400 }
        );
      }

      if (coupon.discountType === 'percentage') {
        serverDiscount = Math.round((serverSubtotal * Number(coupon.discountValue)) / 100);
        if (coupon.maxDiscountCap && Number(coupon.maxDiscountCap) > 0) {
          serverDiscount = Math.min(serverDiscount, Number(coupon.maxDiscountCap));
        }
      } else {
        serverDiscount = Math.min(serverSubtotal, Number(coupon.discountValue));
      }
    }

    const serverShippingFee = serverSubtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const serverTotal = Math.max(0, serverSubtotal - serverDiscount + serverShippingFee);

    const finalAddress = String(address).trim();
    const finalCity = String(city).trim();
    const finalState = String(state).trim();
    const finalPincode = String(pincode).trim();

    // Generate unique human-readable Order ID: RKW-YYYYMMDD-XXXXXX
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomHex = Math.floor(100000 + Math.random() * 900000).toString();
    const orderId = `RKW-${dateStr}-${randomHex}`;

    const formattedDate = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const itemsSummary = verifiedItems
      .map(it => `${it.name} (${it.size}) x${it.quantity} @ ₹${it.price}`)
      .join('; ');

    const newOrder = {
      orderId,
      customerName: String(customerName).trim(),
      phone: String(phone).trim(),
      email: cleanEmail,
      address: finalAddress,
      city: finalCity,
      state: finalState,
      pincode: finalPincode,
      items: verifiedItems,
      itemsSummary,
      subtotal: serverSubtotal,
      discount: serverDiscount,
      shippingFee: serverShippingFee,
      total: serverTotal,
      paymentMethod: String(paymentMethod),
      couponCode: cleanCouponCode,
      notes: String(notes || '').trim(),
      status: 'pending_confirmation',
      createdAt: new Date(),
      dateFormatted: formattedDate,
      googleSheetSynced: false,
      emailsDispatched: false,
    };

    // 1. Save to MongoDB Database
    const ordersCol = await getOrdersCollection();
    await ordersCol.insertOne(newOrder);

    // 2. Track coupon usage if a valid coupon was used
    if (cleanCouponCode) {
      try {
        const couponsCol = await getCouponsCollection();
        await couponsCol.updateOne(
          { code: cleanCouponCode },
          {
            $inc: { usageCount: 1 },
            $push: {
              usedBy: {
                orderId,
                customerName: newOrder.customerName,
                phone: cleanPhone,
                discountAmount: serverDiscount,
                usedAt: new Date(),
              },
            } as any,
          }
        );
      } catch (err) {
        console.error('Failed to log coupon usage:', err);
      }
    }

    const sheetNotes = newOrder.notes;

    // 3. Await Google Sheet sync & Email notifications concurrently so serverless runtimes complete them reliably
    const [sheetResult, emailResult] = await Promise.allSettled([
      syncOrderToGoogleSheet({
        orderId,
        date: formattedDate,
        customerName: newOrder.customerName,
        phone: newOrder.phone,
        email: cleanEmail,
        address: newOrder.address,
        city: newOrder.city,
        state: newOrder.state,
        pincode: newOrder.pincode,
        itemsSummary,
        subtotal: serverSubtotal,
        shippingFee: serverShippingFee,
        total: serverTotal,
        paymentMethod: newOrder.paymentMethod,
        status: 'Pending Confirmation',
        notes: sheetNotes,
      }),
      sendOrderEmails({
        orderId,
        customerName: newOrder.customerName,
        phone: newOrder.phone,
        email: cleanEmail,
        address: newOrder.address,
        city: newOrder.city,
        state: newOrder.state,
        pincode: newOrder.pincode,
        items: verifiedItems.map(it => ({
          name: it.name,
          size: it.size,
          quantity: it.quantity,
          price: it.price,
          total: it.quantity * it.price,
        })),
        subtotal: serverSubtotal,
        discount: serverDiscount,
        couponCode: cleanCouponCode,
        shippingFee: serverShippingFee,
        total: serverTotal,
        paymentMethod: newOrder.paymentMethod,
        date: formattedDate,
      }),
    ]);

    const googleSheetSynced = sheetResult.status === 'fulfilled' && Boolean(sheetResult.value?.success);
    const emailRes = emailResult.status === 'fulfilled' ? emailResult.value : { customerSent: false, adminSent: false };
    const emailsDispatched = Boolean(emailRes.customerSent || emailRes.adminSent);

    await ordersCol.updateOne(
      { orderId },
      {
        $set: {
          googleSheetSynced,
          emailsDispatched,
          customerEmailSent: Boolean(emailRes.customerSent),
          adminEmailSent: Boolean(emailRes.adminSent),
        },
      }
    );

    return NextResponse.json({
      success: true,
      orderId,
      date: formattedDate,
      subtotal: serverSubtotal,
      discount: serverDiscount,
      shippingFee: serverShippingFee,
      total: serverTotal,
      emailsDispatched,
      message: 'Your order has been accepted. Our customer care will contact you to confirm the order.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Failed to create order:', message);
    return NextResponse.json({ error: 'Unable to process order. Please try again.' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');

    const query: Record<string, unknown> = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { orderId: { $regex: safeSearch, $options: 'i' } },
        { customerName: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const ordersCol = await getOrdersCollection();
    const orders = await ordersCol
      .find(query)
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json({ success: true, orders });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Failed to fetch orders:', message);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
