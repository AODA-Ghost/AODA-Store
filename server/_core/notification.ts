export type OwnerNotification = {
  title: string;
  content: string;
};

export async function notifyOwner(notification: OwnerNotification): Promise<void> {
  console.info(`[Owner notification] ${notification.title}: ${notification.content}`);
}
