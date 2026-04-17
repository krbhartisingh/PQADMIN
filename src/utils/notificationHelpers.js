import NotificationService from '@/services/notificationService.js';

// Helper function to send quiz completion notification
export async function sendQuizCompletionNotification(userId, quizData) {
  return await NotificationService.sendNotification(userId, {
    title: 'Quiz Completed!',
    body: `You scored ${quizData.score}% on ${quizData.name}`,
    type: 'success',
    data: { quizId: quizData.id, score: quizData.score }
  });
}

// Helper function to send payment notification
export async function sendPaymentNotification(userId, paymentData) {
  return await NotificationService.sendNotification(userId, {
    title: 'Payment Successful',
    body: `Payment of $${paymentData.amount} processed successfully`,
    type: 'success',
    data: { transactionId: paymentData.id }
  });
}

// Helper function to send system announcement
export async function sendSystemAnnouncement(userIds, title, message) {
  return await NotificationService.sendBulkNotification(userIds, {
    title,
    body: message,
    type: 'info'
  });
}

// Helper function to send error notification
export async function sendErrorNotification(userId, message) {
  return await NotificationService.sendNotification(userId, {
    title: 'Error',
    body: message,
    type: 'error'
  });
}
