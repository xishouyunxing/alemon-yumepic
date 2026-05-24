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

主命令前缀为 `/萌绘生图 xxx`，推荐使用中文命令；旧版 `/st`、`/tst`、`/stcfg` 仅作为兼容入口保留。

### 文生图

```text
/萌绘生图 文生图 一只玻璃质感的未来城市
```

### 图生图

发送带图片的消息：

```text
/萌绘生图 图生图 改成赛博朋克风格
```

或回复一条图片消息：

```text
/萌绘生图 图生图 改成水彩插画
```

图生图最多读取 4 张参考图，优先使用当前消息内的图片；当前消息没有图片时，会尝试通过 `ReplyId + history.list` 读取被回复消息里的图片。回复图片读取依赖平台适配器的历史消息能力。

总帮助：

```text
/萌绘help
/萌绘生图 帮助
```

## 配置命令

仅机器人主人（`IsMaster`）可以修改配置。

```text
/萌绘生图 地址 <baseURL>
/萌绘生图 模型 <modelId>
/萌绘生图 密钥 <apiKey>
/萌绘生图 查看
/萌绘生图 清除密钥
```

示例：

```text
/萌绘生图 地址 https://api.example.com
/萌绘生图 模型 gpt-image-2
/萌绘生图 密钥 sk-xxxx
/萌绘生图 查看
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
/萌绘生图 总开关 开|关
/萌绘生图 群开关 开|关 [群ID]
/萌绘生图 拉黑群 <群ID>
/萌绘生图 取消拉黑群 <群ID>
/萌绘生图 群黑名单
/萌绘生图 每日上限 <数量>
/萌绘生图 群每日上限 <数量>
```

说明：

- `/萌绘生图 总开关 关`：关闭全局生图。
- `/萌绘生图 群开关 关`：在群聊中关闭当前群；也可以写 `/萌绘生图 群开关 关 <群ID>`。
- `/萌绘生图 拉黑群 <群ID>`：加入群黑名单，优先级高于群开关。
- `/萌绘生图 每日上限 100`：设置全局每日最大生成图片数。
- `/萌绘生图 群每日上限 20`：设置每群每日最大生成图片数。
- 限额设置为 `0` 表示不限量。

成功生成并回图后才会记录用量，用量持久化到 `data/usage.json`，按本地日期自动切换。

兼容旧命令仍保留：`/st`、`/tst`、`/stcfg`，新部署建议统一使用 `/萌绘生图 xxx`。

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
