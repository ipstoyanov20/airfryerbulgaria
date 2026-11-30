import { NextRequest, NextResponse } from 'next/server';
import { econtConfig, isEcontConfigured } from '@/lib/econt';
import { priceCart } from '@/lib/cart-pricing';

interface CustomerInfo {
  /** Customer info id returned by the Econt delivery form; links the order to the address picked there. */
  id?: string;
  name?: string;
  phone?: string;
  email?: string;
  cityName?: string;
  postCode?: string;
  address?: string;
  officeCode?: string;
}

/** Sends a cash-on-delivery order to the "Достави с Еконт" shop panel (same request as Econt's WooCommerce plugin). */
export async function POST(request: NextRequest) {
  try {
    if (!isEcontConfigured) {
      return NextResponse.json({ error: 'Доставката с Еконт все още не е конфигурирана.' }, { status: 503 });
    }

    const body = await request.json();
    const customerInfo: CustomerInfo = body.customerInfo ?? {};
    const { lines } = priceCart(body.items);

    if (!customerInfo.name || !customerInfo.phone || !customerInfo.cityName) {
      return NextResponse.json({ error: 'Липсват данни за доставка.' }, { status: 400 });
    }
    if (!customerInfo.officeCode && !customerInfo.address) {
      return NextResponse.json({ error: 'Изберете офис или адрес за доставка.' }, { status: 400 });
    }

    const orderNumber = `AFB-${Date.now()}`;
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin).replace(/\/$/, '');
    const itemName = (l: (typeof lines)[number]) =>
      `${l.product.name} ${l.product.capacity}${l.color ? ` · ${l.color}` : ''}`;

    const order = {
      id: '',
      orderNumber,
      status: '',
      orderTime: '',
      cod: true,
      partialDelivery: '',
      currency: econtConfig.currency,
      shipmentDescription: `Поръчка #${orderNumber}: ${lines.map(itemName).join(', ')}`.slice(0, 255),
      shipmentNumber: '',
      customerInfo: {
        id: customerInfo.id ?? '',
        name: customerInfo.name,
        face: '',
        phone: customerInfo.phone,
        email: customerInfo.email ?? '',
        countryCode: 'BG',
        cityName: customerInfo.cityName,
        postCode: customerInfo.postCode ?? '',
        officeCode: customerInfo.officeCode ?? '',
        zipCode: '',
        address: customerInfo.officeCode ? '' : customerInfo.address ?? '',
        priorityFrom: '',
        priorityTo: '',
      },
      items: lines.map((l) => ({
        name: itemName(l),
        SKU: l.product.id,
        URL: `${appUrl}/product/${l.product.id}`,
        count: l.quantity,
        hideCount: '',
        totalPrice: Math.round(l.product.price * l.quantity * 100) / 100,
        totalWeight: Math.round(l.product.weight * l.quantity * 100) / 100,
      })),
    };

    const response = await fetch(`${econtConfig.serviceUrl}/services/OrdersService.updateOrder.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: econtConfig.privateKey },
      body: JSON.stringify(order),
    });

    const data = await response.json().catch(() => null);
    // Econt reports failures (HTTP 517) as an object with a non-empty `type` and a `message`.
    if (!response.ok || !data || data.type) {
      throw new Error(data?.message || `Econt returned HTTP ${response.status}`);
    }

    return NextResponse.json({ success: true, id: orderNumber });
  } catch (error) {
    console.error('Econt route error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
