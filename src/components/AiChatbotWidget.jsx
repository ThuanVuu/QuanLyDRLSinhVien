import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Sparkles,
  RotateCcw,
  ShieldAlert,
  CalendarPlus,
  Download,
  ExternalLink,
  Database,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatEventDate } from '../utils/dateFormat.js';

const TOOL_LABELS = {
  audit_security_review: 'Đã rà soát nhật ký bảo mật',
  get_system_overview: 'Đã tra cứu thống kê CSDL',
  list_semesters_and_activities: 'Đã tra cứu học kỳ & sự kiện',
  create_activity: 'Đã tạo sự kiện mới',
  list_available_activities: 'Đã tra cứu hoạt động đang mở',
  get_my_drl_summary: 'Đã xem phiếu ĐRL của bạn',
};

function getQuickPrompts(role) {
  if (role === 'admin') {
    return [
      'Rà soát bảo mật tài khoản và nhật ký gần đây',
      'Kiểm tra tài khoản bị khóa hoặc đăng nhập thất bại',
      'Thống kê tổng quan hệ thống ĐRL hiện tại',
      'Hướng dẫn sử dụng chức năng duyệt điểm & bảo mật',
    ];
  }
  if (role === 'creator') {
    return [
      'Tạo giúp tôi một hoạt động phong trào mới',
      'Xem danh sách học kỳ và sự kiện hiện có',
      'Hướng dẫn đối chiếu điểm danh từ Excel / Google Sheets',
    ];
  }
  return [
    'Gợi ý hoạt động phong trào đang mở phù hợp với tôi',
    'Xem tình hình điểm rèn luyện hiện tại của tôi',
    'Hướng dẫn cách tự đánh giá ĐRL và quét mã QR điểm danh',
  ];
}

function getWelcomeMessage(user) {
  if (user?.role === 'admin') {
    return `Xin chào **${user.fullName}**! Tôi là **Trợ lý AI HCE DRL**.\n\nVới quyền **Quản trị viên**, tôi có thể giúp bạn:\n- **Rà soát bảo mật tài khoản** trực tiếp từ Nhật ký bảo mật & báo cáo cảnh báo bất thường\n- **Tra cứu thống kê** tổng quan ĐRL, tài khoản, sự kiện trong cơ sở dữ liệu\n- **Hướng dẫn sử dụng** các tính năng trên hệ thống\n\nBạn cần tôi kiểm tra nội dung nào?`;
  }
  if (user?.role === 'creator') {
    return `Xin chào **${user.fullName}**! Tôi là **Trợ lý AI HCE DRL**.\n\nVới quyền **Ban tổ chức**, tôi có thể giúp bạn:\n- **Tạo hoạt động phong trào mới** kèm mã QR điểm danh (tôi sẽ hỏi kỹ thông tin và xác nhận với bạn trước khi lưu)\n- **Tra cứu học kỳ & sự kiện** hiện đang có trên hệ thống\n- **Hướng dẫn** lấy mã QR, tải file \`.xlsx\` và đối chiếu điểm danh\n\nBạn muốn tôi hỗ trợ gì hôm nay?`;
  }
  return `Xin chào **${user?.fullName || 'bạn'}**! Tôi là **Trợ lý AI HCE DRL**.\n\nTôi có thể giúp bạn:\n- **Gợi ý các hoạt động phong trào đang mở** phù hợp để cộng điểm rèn luyện\n- **Tra cứu nhanh tình hình ĐRL** và hoạt động bạn đã tham gia\n- **Hướng dẫn sử dụng trang web** (tự đánh giá ĐRL, quét mã QR điểm danh, cập nhật avatar...)\n\nBạn đang quan tâm điều gì?`;
}

function renderInlineMarkdown(text) {
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b-${keyIdx++}`} style={{ fontWeight: 700, color: '#0f172a' }}>
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code key={`c-${keyIdx++}`} className="ai-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="ai-msg-rich">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} style={{ height: 6 }} />;
        }
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="ai-msg-bullet">
              <span className="ai-bullet-dot">•</span>
              <span>{renderInlineMarkdown(bulletMatch[1])}</span>
            </div>
          );
        }
        const numMatch = trimmed.match(/^(\d+[.)])\s+(.*)$/);
        if (numMatch) {
          return (
            <div key={idx} className="ai-msg-bullet">
              <span className="ai-bullet-num">{numMatch[1]}</span>
              <span>{renderInlineMarkdown(numMatch[2])}</span>
            </div>
          );
        }
        return (
          <p key={idx} className="ai-msg-para">
            {renderInlineMarkdown(line)}
          </p>
        );
      })}
    </div>
  );
}

export default function AiChatbotWidget() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState({ checked: false, configured: true, model: 'gemini-3.5-flash-lite' });
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'model',
      text: getWelcomeMessage(user),
      toolsUsed: [],
      actions: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const quickPrompts = useMemo(() => getQuickPrompts(user?.role), [user?.role]);

  // Reset hội thoại khi đổi tài khoản đăng nhập
  useEffect(() => {
    setMessages([
      {
        id: `welcome-${user?.id || 'guest'}`,
        role: 'model',
        text: getWelcomeMessage(user),
        toolsUsed: [],
        actions: [],
      },
    ]);
    setErrorMsg('');
  }, [user?.id, user?.role]);

  // Kiểm tra trạng thái cấu hình Gemini khi mở khung chat lần đầu
  useEffect(() => {
    if (!isOpen || status.checked) return;
    api
      .get('/chat/status')
      .then((res) => {
        setStatus({
          checked: true,
          configured: Boolean(res.configured),
          model: res.model || 'gemini-3.5-flash-lite',
        });
      })
      .catch(() => {
        setStatus((prev) => ({ ...prev, checked: true }));
      });
  }, [isOpen, status.checked]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, messages, sending]);

  const handleReset = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'model',
        text: getWelcomeMessage(user),
        toolsUsed: [],
        actions: [],
      },
    ]);
    setErrorMsg('');
  };

  const handleSend = async (customText) => {
    const content = (typeof customText === 'string' ? customText : input).trim();
    if (!content || sending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: content,
    };

    // Lịch sử gửi lên server (bỏ tin nhắn welcome tĩnh)
    const historyPayload = messages
      .filter((m) => !String(m.id).startsWith('welcome'))
      .slice(-14)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (typeof customText !== 'string') {
      setInput('');
    }
    setErrorMsg('');
    setSending(true);

    try {
      const res = await api.post('/chat/message', {
        message: content,
        history: historyPayload,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: res.reply,
          modelUsed: res.modelUsed,
          toolsUsed: res.toolsUsed || [],
          actions: res.actions || [],
        },
      ]);
      if (res.modelUsed) {
        setStatus((prev) => ({ ...prev, configured: true, model: res.modelUsed }));
      }
    } catch (err) {
      const msg = err?.message || 'Không thể kết nối tới Trợ lý AI. Vui lòng thử lại.';
      setErrorMsg(msg);
      if (err?.data?.code === 'GEMINI_NOT_CONFIGURED') {
        setStatus((prev) => ({ ...prev, configured: false }));
      }
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const roleDisplay =
    user?.role === 'admin'
      ? 'Chế độ Admin • Rà soát bảo mật'
      : user?.role === 'creator'
        ? 'Chế độ Ban tổ chức • Tạo sự kiện'
        : 'Chế độ Sinh viên • Gợi ý hoạt động';

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          className="ai-fab-btn"
          onClick={() => setIsOpen(true)}
          aria-label="Mở Trợ lý AI HCE DRL"
          title="Hỏi Trợ lý AI HCE DRL"
        >
          <span className="ai-fab-icon">
            <Sparkles size={20} />
          </span>
          <span className="ai-fab-label">Trợ lý AI</span>
        </button>
      )}

      {isOpen && (
        <div className="ai-chat-panel" role="dialog" aria-label="Trợ lý AI HCE DRL">
          <div className="ai-chat-header">
            <div className="ai-chat-header-info">
              <div className="ai-chat-avatar">
                <Bot size={20} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="ai-chat-title">
                  Trợ lý AI HCE DRL
                  <span className="ai-model-pill">Gemini Flash-Lite</span>
                </div>
                <div className="ai-chat-subtitle">{roleDisplay}</div>
              </div>
            </div>
            <div className="ai-chat-header-actions">
              <button
                type="button"
                className="ai-icon-btn"
                onClick={handleReset}
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
              >
                <RotateCcw size={16} />
              </button>
              <button
                type="button"
                className="ai-icon-btn"
                onClick={() => setIsOpen(false)}
                title="Đóng hộp thoại"
                aria-label="Đóng hộp thoại"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {!status.configured && (
            <div className="ai-config-warning">
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Chưa cấu hình GEMINI_API_KEY:</strong> Vui lòng thêm biến môi trường{' '}
                <code>GEMINI_API_KEY</code> vào <code>backend/.env</code> (hoặc Render Environment)
                để kích hoạt Trợ lý AI.
              </div>
            </div>
          )}

          <div className="ai-chat-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`ai-msg-row ${msg.role === 'user' ? 'user' : 'model'}`}
              >
                <div className={`ai-msg-bubble ${msg.role === 'user' ? 'user' : 'model'}`}>
                  {msg.role === 'model' && msg.toolsUsed?.length > 0 && (
                    <div className="ai-tools-strip">
                      {msg.toolsUsed.map((t) => (
                        <span key={t} className="ai-tool-chip">
                          {t === 'audit_security_review' ? (
                            <ShieldAlert size={11} />
                          ) : t === 'create_activity' ? (
                            <CalendarPlus size={11} />
                          ) : (
                            <Database size={11} />
                          )}
                          {TOOL_LABELS[t] || t}
                        </span>
                      ))}
                    </div>
                  )}

                  {msg.role === 'user' ? (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                  ) : (
                    <FormattedMessage text={msg.text} />
                  )}

                  {msg.actions?.map((act, aIdx) =>
                    act.type === 'activity_created' ? (
                      <div key={aIdx} className="ai-activity-created-card">
                        <div className="ai-activity-created-head">
                          <CalendarPlus size={15} color="#059669" />
                          <span>Sự kiện mới đã được lưu vào CSDL</span>
                        </div>
                        <div className="ai-activity-created-title">{act.activity.title}</div>
                        <div className="ai-activity-created-meta">
                          <span>Nhóm {act.activity.criterion_group}</span>
                          <span>+{act.activity.points} điểm</span>
                          <span>{formatEventDate(act.activity.event_date)}</span>
                          {act.activity.start_time && act.activity.end_time && (
                            <span>
                              {act.activity.start_time} – {act.activity.end_time}
                            </span>
                          )}
                        </div>
                        {act.qr?.qrDataUrl && (
                          <div className="ai-activity-qr-wrap">
                            <img
                              src={act.qr.qrDataUrl}
                              alt={`QR ${act.activity.title}`}
                              className="ai-activity-qr-img"
                            />
                            <div className="ai-activity-qr-actions">
                              <a
                                href={act.qr.qrDataUrl}
                                download={`qr-su-kien-${act.activity.id}.png`}
                                className="btn btn-secondary btn-sm"
                              >
                                <Download size={13} /> Tải mã QR
                              </a>
                              <Link
                                to="/activities"
                                className="btn btn-primary btn-sm"
                                onClick={() => setIsOpen(false)}
                              >
                                <ExternalLink size={13} /> Mở trang sự kiện
                              </Link>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="ai-msg-row model">
                <div className="ai-msg-bubble model ai-typing-bubble">
                  <span className="ai-typing-dots">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span>Trợ lý AI đang xử lý & tra cứu dữ liệu...</span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="ai-chat-error">
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {messages.length <= 2 && !sending && (
            <div className="ai-quick-prompts">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="ai-prompt-chip"
                  onClick={() => handleSend(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <div className="ai-chat-input-bar">
            <textarea
              ref={inputRef}
              className="ai-chat-textarea"
              rows={1}
              placeholder="Nhập câu hỏi hoặc yêu cầu cho Trợ lý AI..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
            />
            <button
              type="button"
              className="ai-send-btn"
              onClick={() => handleSend()}
              disabled={sending || !input.trim()}
              aria-label="Gửi tin nhắn"
            >
              <Send size={17} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
