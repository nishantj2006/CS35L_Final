function Message({ text, success }) {
  if (!text) {
    return null;
  }
  return <p className={success ? 'message success' : 'message error'}>{text}</p>;
}

export default Message;
