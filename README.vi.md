# Feynman Board

[English](README.md)

Học bằng cách giảng lại. Bạn vẽ, chỉ và nói trên bảng phấn. Claude đóng vai một học sinh chưa biết gì về chủ đề, phản ứng mỗi khi bạn dừng. Khi bạn giảng xong, giám khảo đối chiếu bài giảng với kiến thức đúng và cho biết phần nào nên giảng lại.

![Bảng giữa buổi giảng: học sinh giơ tay và khoanh khung DNS đang thắc mắc](docs/board.jpg)

## Có gì

- **Hiểu thứ tự bạn vẽ.** Từng nét, chữ, mũi tên và lần chỉ tay được ghi kèm mốc thời gian, cạnh lời bạn nói lúc đó. Nhờ vậy Claude biết "cái này" là cái nào.
- **Phản ứng như người nghe.** Học sinh gật gù, nhăn mặt hoặc giơ tay, và khoanh chỗ đang thắc mắc trên bảng.
- **Không sửa hộ bạn.** Học sinh được dặn tin đúng những gì bạn giảng. Giám khảo đọc bản ghi gốc chứ không chỉ đọc phần học sinh tóm tắt, nên lỗi không bị lấp đi.
- **Tách sai với khó hiểu.** Báo cáo chia riêng chỗ bạn giảng sai, chỗ bỏ sót và chỗ đúng nhưng khó theo dõi.
- **Tua lại bài giảng.** Xem lại bảng được vẽ từng nét kèm lời bạn nói, hoặc bấm vào lỗi để nhảy đến đúng lúc đó.
- **Tạo video.** Biến bài giảng thành video có phụ đề để đăng. Video không có tiếng, và thời gian ghi ngắn hơn bài giảng một chút.
- **Vá đúng chỗ hổng.** Một nút bấm mở bài giảng ngắn chỉ về phần bạn giảng sai.
- **Nhớ lần trước.** Giảng lại cùng chủ đề, giám khảo sẽ nói lỗi cũ nào đã hết. Chủ đề đến hạn ôn sau 1 ngày, rồi 3, 7, 14, 30 ngày khi bạn giảng đúng dần.
- **Biết nói.** Nếu trình duyệt có giọng đọc cho ngôn ngữ bài giảng, học sinh có thể hỏi thành tiếng để bạn không phải rời mắt khỏi bảng.
- **Dùng tài liệu của bạn.** Dán ghi chú vào để giám khảo đối chiếu.
- **Vừa với điện thoại.** Cầm dọc thì bảng cao lên cho chữ dễ đọc. Xoay ngang thì khay phấn đứng cạnh bảng.

## Dùng thử ngay

**[Mở bảng giảng](https://phat-netizen.github.io/feynman-board/)** trong trình duyệt, không cần cài gì hay tạo tài khoản. Bấm "Xem bài mẫu" để xem một buổi giảng, rồi tự giảng bài của bạn. Ở trang này học sinh chỉ ngồi nghe: giảng xong, bạn gửi lời giảng kèm hình bảng sang Claude, ChatGPT, Gemini hoặc AI khác để được chấm.

## Để học sinh biết hỏi lại

Cần [Node.js](https://nodejs.org) 20 trở lên và [Claude Code](https://claude.com/claude-code) đã đăng nhập. Sau đó chỉ cần một lệnh:

```sh
npx github:phat-netizen/feynman-board
```

Bảng mở ở `http://127.0.0.1:4747`. Muốn dùng mic thì mở bằng Chrome hoặc Edge, hoặc Safari nếu dùng iPhone. Trình duyệt khác thì gõ chữ. Trong menu trình duyệt có mục cài trang thành app có cửa sổ riêng.

### Plugin cho Claude Code

```
/plugin marketplace add phat-netizen/feynman-board
/plugin install feynman-board@feynman-board
```

Sau đó nói "để tôi giảng lại cho nghe" hoặc gõ `/feynman-board:feynman`. Claude đang chat với bạn sẽ làm học sinh.

### Claude Desktop hoặc ứng dụng MCP khác

Thêm đoạn này vào cấu hình MCP:

```json
{
  "mcpServers": {
    "feynman-board": { "command": "npx", "args": ["-y", "github:phat-netizen/feynman-board", "--mcp"] }
  }
}
```

Rồi bảo Claude mở bảng.

## Riêng tư và chi phí

- Lời giảng và ảnh bảng được gửi tới Claude bằng tài khoản của bạn và tính vào hạn mức. Khi bật "Tự phản ứng", mỗi lần bạn dừng sau khi nói thêm là một lượt gọi.
- Trong app, trình duyệt tự nhận giọng nói. Chrome và Edge gửi âm thanh tới Google hoặc Microsoft để chép thành chữ, còn Safari có thể gửi tới Apple.
- Bản web không có máy chủ đứng sau. Ngoài âm thanh mic nói ở trên, bài giảng chỉ rời trình duyệt khi bạn tự chép hoặc gửi đi.
- Bài giảng và báo cáo nằm trong bộ nhớ trình duyệt. Server chỉ nghe trên máy bạn và từ chối yêu cầu từ trang web khác.
- Giám khảo là AI và có thể nhầm. Điều gì quan trọng thì hãy kiểm tra lại.

Phần cài đặt model, cổng và cách code được tổ chức nằm trong [README tiếng Anh](README.md).

## Giấy phép

[MIT](LICENSE)
