# alemon-yumepic

基于 AlemonJS 的生图插件，支持文生图与图生图。

插件直接请求 OpenAI Images 兼容格式的上游服务，不调用 `image2` 后端登录、任务队列或轮询接口。`baseURL`、`modelId`、`apiKey` 以及权限策略都通过聊天命令配置，并持久化到本地 `data/config.json`。

## 环境要求

- Node.js 20+
- AlemonJS 2.x
- 一个支持 OpenAI Images API 兼容格式的上游生图服务

## 安装

```bash
npm install
npm run build
```

开发调试：

```bash
npm run dev
```

测试：

```bash
npm test
```

## 使用命令

### 文生图

```text
/st 一只玻璃质感的未来城市
```

### 图生图

发送带图片的消息：

```text
/tst 改成赛博朋克风格
```

或回复一条图片消息：

```text
/tst 改成水彩插画
```

图生图最多读取 4 张参考图，优先使用当前消息内的图片；当前消息没有图片时，会尝试通过 `ReplyId + history.list` 读取被回复消息里的图片。回复图片读取依赖平台适配器的历史消息能力。

## 配置命令

仅机器人主人（`IsMaster`）可以修改配置。

```text
/stcfg baseURL <url>
/stcfg model <modelId>
/stcfg key <apiKey>
/stcfg show
/stcfg clear key
```

示例：

```text
/stcfg baseURL https://api.example.com
/stcfg model gpt-image-2
/stcfg key sk-xxxx
/stcfg show
```

`baseURL` 会自动规范化：

- 如果已经以 `/v1/images/generations` 结尾，则直接使用。
- 否则自动追加 `/v1/images/generations`。

默认生成参数：

```json
{
  "quality": "auto",
  "size": "auto",
  "n": 1,
  "format": "png"
}
```

这些生成参数不提供聊天命令调整，避免普通使用时误改。

## 权限与额度

仅 `IsMaster` 可执行以下命令：

```text
/stcfg enable on|off
/stcfg group on|off [groupId]
/stcfg blacklist add <groupId>
/stcfg blacklist remove <groupId>
/stcfg blacklist list
/stcfg limit daily <number>
/stcfg limit group <number>
```

说明：

- `/stcfg enable off`：关闭全局生图。
- `/stcfg group off`：在群聊中关闭当前群；也可以写 `/stcfg group off <groupId>`。
- `/stcfg blacklist add <groupId>`：加入群黑名单，优先级高于群开关。
- `/stcfg limit daily 100`：设置全局每日最大生成图片数。
- `/stcfg limit group 20`：设置每群每日最大生成图片数。
- 限额设置为 `0` 表示不限量。

成功生成并回图后才会记录用量，用量持久化到 `data/usage.json`，按本地日期自动切换。

## 接口格式

文生图使用 JSON：

```json
{
  "model": "gpt-image-2",
  "prompt": "一只猫",
  "size": "auto",
  "n": 1,
  "response_format": "b64_json",
  "output_format": "png"
}
```

图生图使用 `multipart/form-data`：

- `model`
- `prompt`
- `size`
- `n`
- `response_format=b64_json`
- `output_format`
- `quality`（非 `auto` 时发送）
- `image`：图片文件，可最多发送 4 张

请求头：

```text
Authorization: Bearer <apiKey>
```

响应兼容以下图片字段：

- `images[]`
- `data[]`
- `base64`
- `b64_json`
- `url`
- `image_url`

## 注意事项

- 图生图只支持可下载 URL 的图片；只有 `FileId` 且没有 `Url` 的图片无法处理。
- 上游返回 URL 图片时，插件会先下载为 Buffer 再发送，避免平台不能直接转发外链。
- `data/config.json` 和 `data/usage.json` 都属于本地运行数据，默认不会提交到仓库。

## 参考

- [AlemonJS](https://alemonjs.com/)
- [alemon-yumepic](https://github.com/xishouyunxing/alemon-yumepic)
