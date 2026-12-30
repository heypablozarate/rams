"use client";

import { MotionRegion } from "@/variants/motion-swap";
import { ButtonBase as OwnButton } from "@/primitives/button";
import { Input as OwnInput } from "@/primitives/input";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { AriaAttributes, ClipboardEvent, KeyboardEvent, MouseEvent } from "react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import type { TargetAndTransition, Transition } from "motion/react";
import { useReducedMotion } from "@/variants/use-motion-preference";
import { X as Xmark } from "rams-icons";
import { motionTokens } from "@/variants/vendor/lib/motion-tokens";
import styles from "./tag-input.module.css";

const MotionOwnInput = motion.create(OwnInput);
const tagMotion = motionTokens.keyframes.tagInput;
const tagStart = { opacity: 0, scale: tagMotion.tagPresenceScale, filter: `blur(${motionTokens.blur.soft}px)` };
const tagRest = { opacity: 1, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } };
const tagLeave: TargetAndTransition = {
  opacity: 0,
  scale: tagMotion.tagPresenceScale,
  filter: `blur(${motionTokens.blur.subtle}px)`,
  transition: { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] },
};
const tagTransition: Transition = {
  ...motionTokens.spring.morph,
  layout: motionTokens.spring.morph,
  opacity: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
  filter: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
};

export interface TagInputProps {
  /** Provide a label here, an associated external label and id, or an ARIA name. */
  label?: string;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Control the pending text separately from committed tags. */
  inputValue?: string;
  onInputValueChange?: (value: string) => void;
  /** Split comma- or line-separated text on paste and draft confirmation, in a single edit. */
  splitOnPaste?: boolean;
  commitOnBlur?: boolean;
  backspaceBehavior?: "select" | "remove";
  name?: string;
  required?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
  placeholder?: string;
  /** A short hint in the empty text input alongside committed tags. */
  placeholderWhenPopulated?: string;
  description?: string;
  id?: string;
}

/** Changed words rise in and unblur while unchanged words hold still. Assistive tech reads the plain copy. */
function MotionText({ text }: { text: string }) {
  const words = text.split(" ");
  return <><span className={styles.srOnly}>{text}</span><span className={styles.words} aria-hidden="true"><AnimatePresence initial={false} mode="popLayout">{words.map((word, index) => <motion.span key={`${index}:${word}`} className={styles.word}
    initial={{ opacity: 0, y: `${tagMotion.messageTravelEm}em`, filter: `blur(${motionTokens.blur.soft}px)` }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
    exit={{ opacity: 0, y: `-${tagMotion.messageTravelEm}em`, filter: `blur(${motionTokens.blur.subtle}px)`, transition: { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] } }}
    transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}>{index < words.length - 1 ? `${word} ` : word}</motion.span>)}</AnimatePresence></span></>;
}

/** Helper copy: the row opens its height on a spring, then the words settle in. */
function FieldMessage({ id, text, className }: { id?: string; text?: string; className?: string }) {
  const reduced = useReducedMotion();
  if (reduced) return text ? <span className={styles.messageSlot}><span id={id} className={className}>{text}</span></span> : null;
  return <AnimatePresence initial={false}>{text ? <MessageRow key="message" id={id} text={text} className={className} /> : null}</AnimatePresence>;
}

/** The row tracks the measured copy, so a longer message that wraps opens its next line instead of snapping. */
function MessageRow({ id, text, className }: { id?: string; text: string; className?: string }) {
  const copyRef = useRef<HTMLSpanElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  useEffect(() => {
    const node = copyRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry?.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <motion.span className={styles.messageSlot} initial={{ height: 0, opacity: 0 }} animate={{ height, opacity: 1 }} exit={{ height: 0, opacity: 0, transition: { height: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.instant } } }} transition={{ height: motionTokens.spring.smooth, opacity: { duration: motionTokens.duration.fast } }}>
    <motion.span ref={copyRef} id={id} className={className} initial={{ y: `${tagMotion.messageTravelEm}em`, filter: `blur(${motionTokens.blur.soft}px)` }} animate={{ y: 0, filter: "blur(0px)" }} transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}><MotionText text={text} /></motion.span>
  </motion.span>;
}

/**
 * Tags keep the field still: a new tag blurs in where its text was typed while the caret glides aside, a removed tag
 * leaves its slot and the rest glide in, and the shell follows wrapped rows on a spring. By default, Backspace or the arrow keys
 * pick a tag first, a ring glides to it, and the next Backspace removes it.
 */
export function TagInput({
  label, value, defaultValue = [], onValueChange, inputValue, onInputValueChange,
  splitOnPaste = false, commitOnBlur = true, backspaceBehavior = "select",
  placeholder = "Add a tag", placeholderWhenPopulated = "", description, id, name, required, readOnly, disabled,
  "aria-label": ariaLabel, "aria-labelledby": labelledBy,
  "aria-describedby": describedBy, "aria-invalid": invalid,
}: TagInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = description ? `${inputId}-description` : undefined;
  const [internal, setInternal] = useState(defaultValue);
  const [internalDraft, setInternalDraft] = useState("");
  const draft = inputValue ?? internalDraft;
  const composing = useRef(false);
  const editable = !disabled && !readOnly;
  function setDraft(next: string) {
    if (next === draft) return;
    if (inputValue === undefined) setInternalDraft(next);
    onInputValueChange?.(next);
  }
  const [picked, setPicked] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const reduced = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  useLayoutEffect(() => {
    if (reduced) for (const controls of scope.animations) controls.complete();
  }, [reduced, scope]);
  const contentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const ringAt = useRef("");
  // The shell follows its wrapped rows on a spring instead of jumping when a tag starts or leaves a line.
  const [height, setHeight] = useState<number | "auto">("auto");
  const tags = value ?? internal;
  const active = editable && picked !== null && tags.includes(picked) ? picked : null;
  useEffect(() => {
    const node = contentRef.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setHeight(node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // The ring measures the picked tag's resting box, glides between picks, and fades in place when the pick clears.
  useLayoutEffect(() => {
    const ring = ringRef.current;
    const node = active === null ? null : contentRef.current?.querySelector<HTMLElement>(`[data-tag="${CSS.escape(active)}"]`);
    if (!ring) return;
    if (reduced) { ringAt.current = ""; return; }
    // It leaves on the same curve as a removed tag, so a picked tag and its ring fade out as one piece.
    if (!node) { if (ringAt.current) animate(ring, { opacity: 0, scale: tagMotion.tagPresenceScale }, { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] }); ringAt.current = ""; return; }
    const box = { x: node.offsetLeft, y: node.offsetTop, width: node.offsetWidth, height: node.offsetHeight };
    const at = Object.values(box).join(" ");
    if (at === ringAt.current) return;
    // A ring that is still fading from the last pick glides on to the next one, so quick Backspaces read as one motion.
    if (ringAt.current || Number(getComputedStyle(ring).opacity) > tagMotion.ringVisibleThreshold) animate(ring, { ...box, opacity: 1, scale: 1 }, { ...motionTokens.spring.morph, opacity: { duration: motionTokens.duration.fast } });
    else animate(ring, { ...box, opacity: [0, 1], scale: [tagMotion.tagPresenceScale, 1] }, { duration: motionTokens.reduced.duration, opacity: { duration: motionTokens.duration.fast }, scale: motionTokens.spring.snappy });
    ringAt.current = at;
  });
  function say(message: string) { setNotice(previous => previous === message ? `${message}\u00a0` : message); }
  function update(next: string[]) { if (value === undefined) setInternal(next); onValueChange?.(next); }
  function pick(tag: string | null) { setPicked(tag); if (tag !== null) say(`${tag} selected. Press Backspace to remove it.`); }
  function commit(text: string) {
    if (!editable || composing.current) return;
    const candidates = splitOnPaste ? text.split(/[,\r\n]+/u) : [text];
    const known = new Map(tags.map(tag => [tag.trim().toLowerCase(), tag]));
    const added: string[] = [];
    let duplicate: string | undefined;
    for (const candidate of candidates) {
      const tag = candidate.trim();
      if (!tag) continue;
      const key = tag.toLowerCase();
      if (known.has(key)) {
        duplicate ??= known.get(key);
        continue;
      }
      known.set(key, tag);
      added.push(tag);
    }
    // Keep a duplicate draft editable in the original single-tag mode.
    if (added.length || splitOnPaste) setDraft("");
    setPicked(null);
    if (added.length) {
      update([...tags, ...added]);
      say(added.length === 1 ? `Added ${added[0]}` : `Added ${added.length} tags`);
    } else if (duplicate) {
      const node = scope.current?.querySelector(`[data-tag="${CSS.escape(duplicate)}"]`);
      if (node && !reduced) animate(node, { scale: [1, tagMotion.duplicatePulseScale, 1] }, { duration: motionTokens.duration.standard + motionTokens.duration.instant, ease: [...motionTokens.ease.inOut] });
      say(`${duplicate} is already added`);
    }
  }
  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    if (!editable || !splitOnPaste || composing.current) return;
    const text = event.clipboardData.getData("text/plain");
    if (!/[,\r\n]/u.test(text)) return;
    event.preventDefault();
    commit(`${draft}\n${text}`);
  }
  function remove(tag: string) {
    if (!editable) return;
    update(tags.filter(item => item !== tag));
    setPicked(null);
    say(`Removed ${tag}`);
    inputRef.current?.focus();
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Some browsers send the confirming key after compositionend with keyCode 229.
    if (composing.current || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
    const { key, currentTarget: input } = event;
    if (!editable) {
      if (key === "Enter") event.preventDefault();
      return;
    }
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0;
    const index = active === null ? tags.length : tags.indexOf(active);
    const rtl = getComputedStyle(input).direction === "rtl";
    const previous = rtl ? "ArrowRight" : "ArrowLeft", next = rtl ? "ArrowLeft" : "ArrowRight";
    let handled = true;
    if (key === "Enter" || key === ",") commit(draft);
    else if ((key === "Backspace" || key === "Delete") && active !== null) remove(active);
    else if (key === "Backspace" && atStart && tags.length) {
      if (backspaceBehavior === "select") pick(tags[tags.length - 1]!);
      else if (!input.value) remove(tags[tags.length - 1]!);
      else handled = false;
    }
    else if (key === previous && (atStart || active !== null) && index > 0) pick(tags[index - 1]!);
    else if (key === next && active !== null) pick(tags[index + 1] ?? null);
    else if (key === "Escape" && active !== null) pick(null);
    else handled = false;
    if (handled) event.preventDefault();
  }
  // A click on a tag picks it without taking focus from the field. The remove button keeps its own press.
  function onTagPointer(event: MouseEvent<HTMLElement>, tag?: string) {
    if (!editable) return;
    // Keep a pointer removal from blurring and committing the draft before the click.
    if (!tag) { event.preventDefault(); return; }
    if ((event.target as HTMLElement).closest("button")) return;
    pick(active === tag ? null : tag); inputRef.current?.focus();
  }
  const move = reduced ? { duration: motionTokens.reduced.duration } : motionTokens.spring.morph;
  const glide = reduced ? { duration: motionTokens.reduced.duration } : motionTokens.spring.smooth;
  return <div className={styles.field} data-slot="tag-input" data-reduced={reduced || undefined}>
    {label && <label htmlFor={inputId}>{label}</label>}
    <motion.div ref={scope} className={styles.control} initial={false} animate={{ height }} transition={reduced ? { duration: motionTokens.reduced.duration, delay: motionTokens.reduced.stagger } : glide}>
      <div ref={contentRef} className={styles.content}
        onClick={event => { if (event.target === event.currentTarget) inputRef.current?.focus(); }}
        onBlur={event => {
          if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
          if (commitOnBlur && draft) commit(draft);
          setPicked(null);
        }}>
        <span ref={ringRef} className={styles.ring} aria-hidden="true" />
        {reduced ? !draft && !tags.length && <span className={styles.placeholder} aria-hidden="true">{placeholder}</span> : <AnimatePresence initial={false}>{!draft && !tags.length && <motion.span key="placeholder" className={styles.placeholder} aria-hidden="true"
          initial={{ opacity: 0, y: `${tagMotion.placeholderTravelEm}em`, filter: `blur(${motionTokens.blur.soft}px)` }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, transition: { duration: motionTokens.reduced.duration } }}
          transition={{ duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}>{placeholder}</motion.span>}</AnimatePresence>}
        <AnimatePresence initial={false} mode="popLayout">{tags.map(tag => (
          <MotionRegion key={tag} className={styles.tag} layout={reduced ? false : "position"}
            data-tag={tag} data-picked={tag === active || undefined}
            onMouseDown={event => onTagPointer(event)} onClick={event => onTagPointer(event, tag)}
            initial={reduced ? false : tagStart} animate={tagRest} exit={tagLeave} transition={tagTransition}>
            <span className={styles.tagLabel}>{tag}</span>
            {!readOnly && <OwnButton type="button" disabled={disabled} onClick={() => remove(tag)} aria-label={`Remove ${tag}`}>
              <Xmark aria-hidden="true" />
            </OwnButton>}
          </MotionRegion>
        ))}</AnimatePresence>
        <MotionOwnInput
          layout={reduced ? false : "position"}
          transition={reduced ? { duration: motionTokens.reduced.duration, delay: motionTokens.reduced.stagger } : { layout: move }}
          ref={inputRef} id={inputId} name={name} value={draft}
          required={required && tags.length === 0} disabled={disabled} readOnly={readOnly}
          onChange={event => { setDraft(event.currentTarget.value); setPicked(null); }}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={() => { composing.current = false; }}
          onKeyDown={onKeyDown} onPaste={onPaste}
          data-populated={tags.length > 0 || undefined}
          placeholder={tags.length ? placeholderWhenPopulated : placeholder}
          aria-label={ariaLabel} aria-labelledby={labelledBy} aria-invalid={invalid}
          aria-describedby={[hintId, describedBy].filter(Boolean).join(" ") || undefined}
        />
      </div>
    </motion.div>
    <span className={styles.srOnly} aria-live="polite">{notice}</span>
    <FieldMessage id={hintId} text={description} className={styles.hint} />
  </div>;
}
