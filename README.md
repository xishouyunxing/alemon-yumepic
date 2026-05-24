# alemonjs-image-plugin

基于 AlemonJS 的生图插件，支持文生图与图生图。

插件直接请求 OpenAI multipart 兼容的生图接口。`baseURL`、`modelId`、`apiKey` 通过聊天指令配置，配置会保存到本地 `data/config.json`。

## 必要环境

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

## 配置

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
  "size": "1024x1024",
  "n": 1,
  "format": "png"
}
```

## 指令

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

回复图片读取依赖平台适配器的历史消息能力。如果当前平台不支持 `history.list`，插件会提示无法读取回复图片。

## 接口格式

文生图使用 JSON：

```json
{
  "model": "gpt-image-2",
  "prompt": "一只猫",
  "size": "1024x1024",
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
- `image`：图片文件，可多张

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

## 注意

- 图生图只支持可下载 URL 的图片；只有 `FileId` 且没有 `Url` 的图片无法处理。
- 上游返回 URL 图片时，插件会先下载为 Buffer 再发送，避免平台不能直接转发外链。

## 免责声明

本项目仅供学习和个人使用。使用者需要自行确保调用的生图服务、模型和生成内容符合所在地区法律法规、平台规则以及上游服务条款。

## 参考

- [AlemonJS](https://alemonjs.com/)
- [萌绘AI](https://github.com/xishouyunxing/alemon-yumepic)
