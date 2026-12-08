// 알림을 받을 ntfy 주제(topic). 이 이름을 아는 사람만 알림을 구독할 수 있어요.
// ntfy 앱에서 이 주제를 구독하면, 이 앱에서 담배를 한 개비 꺼낼 때마다 푸시가 와요.
export const CONFIG = {
  ntfyServer: 'https://ntfy.sh',
  ntfyTopic: 'qs-4cd7621b217aa8c7',
  pricePerCig: 10000,
  cigsPerPack: 20,
};
