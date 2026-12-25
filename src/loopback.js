// lib/loopback.js —— 判断请求是不是本机来的
//
// 为什么要单独一个文件:DSH 的裸 web 路由**必须自己**拒绝非本机请求——框架不会替你挡。
// 每个挂路由的插件都要做这件事,判断逻辑却只有这一份,所以抽出来、写清楚。
//
// 三种写法都要认:
//   127.0.0.1        IPv4 回环
//   ::1              IPv6 回环
//   ::ffff:127.0.0.1 IPv4-mapped IPv6——Windows 上 node 经常给这个形态,
//                    只认前两个的话,本机请求会被自己挡掉。

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

/**
 * 请求是不是从本机发来的。
 * @param req - node:http 请求对象。
 * @returns 是本机时 true。
 */
export function isLoopback(req) {
  const address = req?.socket?.remoteAddress;
  return typeof address === "string" && LOOPBACK.has(address);
}
