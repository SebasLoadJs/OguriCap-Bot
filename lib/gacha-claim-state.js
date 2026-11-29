// Only an exact quote of the current roll is eligible, never arbitrary quoted text.
export function currentQuotedRoll(chat, quoted) {
  const id = quoted?.key?.id || quoted?.id
  const characterId = chat?.lastRolledCharacter?.id
  if (!id || !chat?.lastRolledMsgId || id !== chat.lastRolledMsgId ||
      characterId == null || characterId === '' || String(characterId) !== String(chat.lastRolledId)) return null
  return { messageId: id, characterId: String(characterId) }
}

export function sameRoll(chat, roll) {
  return Boolean(roll && chat?.lastRolledMsgId === roll.messageId &&
    String(chat?.lastRolledId) === roll.characterId &&
    String(chat?.lastRolledCharacter?.id) === roll.characterId)
}
