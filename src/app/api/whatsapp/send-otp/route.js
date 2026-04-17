import { NextResponse } from 'next/server';
import { WhatsAppService } from '../../../../services/whatsappService.js';

export async function POST(request) {
  try {
    const { phone, otp, type = 'login', metadata = {} } = await request.json();

    if (!phone || !otp) {
      return NextResponse.json(
        { success: false, message: 'Phone number and OTP are required' },
        { status: 400 }
      );
    }

    // Validate type
    const validTypes = ['login', 'register', 'setup'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { success: false, message: `Invalid type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      );
    }

    const result = await WhatsAppService.sendOTP(phone, otp, type, {
      ...metadata,
      source: 'api_endpoint',
      timestamp: new Date()
    });

    return NextResponse.json({
      success: true,
      message: 'WhatsApp OTP sent successfully',
      data: result.data
    });

  } catch (error) {
    console.error('WhatsApp OTP API error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'stats') {
      // Get statistics
      const stats = await WhatsAppService.getStatistics();
      return NextResponse.json({
        success: true,
        message: 'WhatsApp service statistics',
        data: stats
      });
    }

    return NextResponse.json({
      success: false,
      message: 'Invalid request. Use action=stats',
      usage: {
        stats: 'GET /api/whatsapp/send-otp?action=stats'
      }
    }, { status: 400 });

  } catch (error) {
    console.error('WhatsApp OTP API error:', error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
