import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

// Initialize Firebase Admin SDK
let app;
let messaging;

try {
  if (getApps().length === 0) {
    app = initializeApp({
      credential: cert({
        projectId: 'padhaq-2b6e8',
        clientEmail: 'firebase-adminsdk-fbsvc@padhaq-2b6e8.iam.gserviceaccount.com',
        privateKey: `-----BEGIN PRIVATE KEY-----
MIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQC3O9lo0VWO9oUB
38lDIIaIpsAGArHA3OqeT1B8lZjptZYTHo+ztXngZo9h1ug3B2UoeZanaQdE14fZ
3H8wW3MRoRdKV4oze71bmmb9LElih3tvLwJPbKWewuetkel03uUM0QFk12VNgnqp
E7jjmxv3O0T7al9unkaLDHWORxPmrTNDu/vmA5+4hbtwQXqmv1c1WIBPDM+k1UG0
KlPs10g52BUiSG/V1qkBrzu6LcWiesGci/VJaUujALGkTXYoSqH7rCImcbxZ1aS/
qNeifoiII0LwtAdLTfJo9BE9z/3uWJ6xyQpWS/cIOzoWCK5oUOUXl8kSp5DwToeC
QaWvFq2lAgMBAAECggEADuJz/AWLRXiFn/wZmZQeEaI4FZTo8yGPBoqrX194oz2O
wiFYq5DJpH64VYqTZQr6/vF3mURZJJC8lqhIhblcDNnQ7kdTsPBzlqohhR3wnSoj
zwmazrBk+NNc5hblB8smgKbGzfYIYuY/SBZTzdt3B1ufdCv1MiN12AxMTWE9Pt7+
LLz6m7llUF44IChh5pd7ejUMCWv/zxCJZ3OK1pMi6EJ0eZjTwF8QktG7igh0O0IC
M2z5lVDld56Hhvx8l/LfSoY/mo/XA1JUfr2ZOsv9BvlYiCEv7dfLyk0xu+WBkNm/
hrwCp36MRI+66v1CfKsFCvFFUJ9OKudNhD5jcfqrAQKBgQDrVTlntJEyANkeKZvc
FHv5MgcKLB36CMELWV/GqqatBNqIkH8/Uhd7HyY4HKuAq0pcBHvmJQvAKEdL+o83
uGApbGFAUOjDGGSwydQ3UmIj826tBpG0e6KbGOtbuqf7nnVk3VadFrOgnZQ9hQN9
jmMrZGWgpMYHk4XWH6htM5+9AQKBgQDHU1PuMGm2CeyqbvqiJJuUE7bpfDc0k8eK
QQT8pSQRkI22f5IW+7UJIOBk2GEEVtuAle0sCj5SuYNghF4H+4AXn10Ne026REYa
0p1jbbWqLP04R44ww7uo9Wp6oEwQSb3SEoAvUBpf6I37juJH/xAiEsbREsmclkK6
YAS4gbXcpQKBgDDtxUO0nUOiPYIx8H/vml8TcbdBuPHVhB2R9YHe1Uy/55fhQzOt
I8irj0y3WUklVA6RuBj/ttO7DCfV7pUNNqEmMYonyF1X4weGzyK5dEI5SNecuAqo
cgSBR94IjwiXx5yzEGEU6UAJw1qPH0ypoCDTfPXLjIjiuT7t0hzyUNIBAoGAX5Oc
Pi1mswxFOGAovBDzrOhbH9AZJJPr7WZJ/t8s0WNQIH9BTNX7M9pY3uJGeu8vJ5Q8
eo6a3c3oqiIueINnI2yeEPXcCoHsX7Y4E9IqduRFs3PUQZvJYzXyjcRJVNIXPCD0
6DrvuqdnVYVpCX7LfJsmTGBG3lfKvVWHTfWcf6UCgYBUmrH8+Kd1so5EzKuC7OZN
dVtjHhARD2Pe99vrCrHwRiEEbyVbhp7x9HJHC6CwQbp6XVSPTJA696gOn1cM9ckd
JT8fByL17UkxO0ftmLJ7CgYIEyHUViGTSiKYHR0ybQJzDS8k7owU4ZoV8P0OJ/G1
gko5kkoOJ0UM3DzWQfdGZw==
-----END PRIVATE KEY-----`.replace(/\\n/g, '\n'),
      }),
    });
  } else {
    app = getApps()[0];
  }

  messaging = getMessaging(app);
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase initialization error:', error);
}

export { messaging };
export default app;
