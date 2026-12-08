import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { fadeUp, stagger, inView } from "../lib/motion";
import { Nav } from "../components/Nav";
import { Footer } from "../components/Footer";
import { ContactSection } from "../solutions/SolutionsPage";
import "../solutions/SolutionsPage.css";
import "./TwinMediaPage.css";

/**
 * /twin-media: the Twin Media product page, built around Reyda's Twin Media
 * video (Bill, 2026-12-01: "I want that video here, and I want it to talk
 * about each one"). The video names six video types; each type card jumps
 * the player to its segment.
 */
const VIDEO = { src: "/videos/twin-media-1.mp4", poster: "/videos/twin-media-1.jpg", duration: 53 };

interface VideoType { id: string; n: string; title: string; tagline: string; body: string; bestFor: string; format: string; at: number; end: number; thumb?: string }

/** Segment start times (seconds) were read off the video's title cards. */
const TYPES: VideoType[] = [
  { id: "story", n: "01", title: "Twin Story", tagline: "Your why, in your own words", body: "Your AI twin tells the story behind the business: how it started, what you learned, who you serve. Built from your script and your photos or footage.", bestFor: "Origin stories, lessons learned, client wins, behind the scenes", format: "Vertical or square · under 3 min", at: 9, end: 16 },
  { id: "reacts", n: "02", title: "AI Twin Reacts", tagline: "Your take on any clip or headline", body: "Send a clip or a headline and your twin reacts to it on camera, with your intro and outro, in your voice.", bestFor: "AI news, interviews, industry trends, hot topics", format: "Vertical 9:16 · under 3 min", at: 16, end: 22 },
  { id: "podcast", n: "03", title: "AI Podcast", tagline: "Episodes + highlight cuts", body: "A long-form conversation between an AI host and your twin, cut into full episodes and short highlights for social.", bestFor: "Expert talks, interviews, educational series", format: "Horizontal 16:9 · up to 30 min, plus shorts", at: 22, end: 27.5 },
  { id: "explainer", n: "04", title: "AI Explainer", tagline: "Show how your product works", body: "Screen recordings and your twin's narration walk a customer through your product or process, step by step.", bestFor: "Product walkthroughs, tutorials, onboarding", format: "Vertical or horizontal · under 3 min", at: 27.5, end: 32 , thumb: "/videos/twin-media-type-explainer.jpg"},
  { id: "motion", n: "05", title: "Twin Motion", tagline: "Animate your character", body: "An animated character carries your message: XAPPY, a mascot, or a character made for your brand.", bestFor: "Skits, ads, storytelling, social content with a persona", format: "Vertical 9:16 · under 3 min", at: 32, end: 39.5 , thumb: "/videos/twin-media-type-motion.jpg"},
  { id: "cinematic", n: "06", title: "Cinematic", tagline: "Launch with a 30-second trailer", body: "A cinematic trailer for a launch, a premiere or a brand moment, with your twin as the lead.", bestFor: "Product launches, event promos, brand films", format: "30-second trailer · vertical or horizontal", at: 40, end: 47 , thumb: "/videos/twin-media-type-cinematic.jpg"},
];

export function TwinMediaPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => { document.title = "XAPPX · Twin Media"; }, []);

  const play = useCallback((t: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = t;
    v.muted = false;
    void v.play().catch(() => undefined);
    const r = v.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) v.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);

  const onTime = () => {
    const t = videoRef.current?.currentTime ?? 0;
    const seg = TYPES.find((x) => t >= x.at && t < x.end);
    setCurrent(seg ? seg.id : null);
  };

  return (
    <>
      <Nav />
      <main className="tm">
        <section className="tm__hero">
          <div className="container tm__hero-in">
            <motion.div variants={stagger(0.1)} initial="hidden" animate="show">
              <motion.p className="eyebrow" variants={fadeUp}>Twin Media</motion.p>
              <motion.h1 className="tm__title" variants={fadeUp}>Six kinds of video. <span>One AI twin of you.</span></motion.h1>
              <motion.p className="lede tm__lede" variants={fadeUp}>
                Twin Media turns a short brief into finished video, presented by the AI twin of you or by XAPPY. Launching a product, sharing your story, reacting to the news or running a podcast: pick the type, send the brief, approve the cut.
              </motion.p>
              <motion.div className="tm__cta" variants={fadeUp}>
                <a className="btn btn-primary" href="#contact" data-product="Twin Media">Request media</a>
                <a className="btn btn-ghost" href="#types">See the six types</a>
              </motion.div>
              <motion.p className="tm__credits" variants={fadeUp}>Sold as Twin Media credits. Use them with or without a Twin Agent.</motion.p>
            </motion.div>
            <motion.div className="tm__visual" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}>
              <div className="tm__player">
                <video
                  ref={videoRef} className="tm__video" src={VIDEO.src} poster={VIDEO.poster}
                  controls playsInline preload="metadata" onTimeUpdate={onTime} onEnded={() => setCurrent(null)}
                  aria-label="Twin Media: the six video types, presented by Bill's AI twin"
                />
              </div>
              <div className="tm__chapters" role="group" aria-label="Jump to a video type">
                {TYPES.map((t) => (
                  <button type="button" key={t.id} className={"tm__chip" + (current === t.id ? " is-on" : "")} onClick={() => play(t.at)}>
                    <span className="tm__chip-n">{t.n}</span>{t.title}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        <section className="tm__what section" id="types">
          <div className="container">
            <motion.div variants={stagger(0.08)} initial="hidden" whileInView="show" viewport={inView}>
              <motion.p className="eyebrow" variants={fadeUp}>What we make</motion.p>
              <motion.h2 variants={fadeUp}>Six video types. Every one presented by your twin.</motion.h2>
              <motion.p className="lede tm__what-lede" variants={fadeUp}>Each card plays its part of the video above. Your twin needs only a few photos and a short voice sample; after that, every type is a brief away.</motion.p>
            </motion.div>
            <motion.div className="tm__grid" variants={stagger(0.06)} initial="hidden" whileInView="show" viewport={inView}>
              {TYPES.map((t) => (
                <motion.article className={"tm__card" + (current === t.id ? " is-playing" : "")} key={t.id} variants={fadeUp}>
                  <button type="button" className={"tm__thumb" + (t.thumb ? "" : " tm__thumb--card")} onClick={() => play(t.at)} aria-label={`Play the ${t.title} clip`}>
                    {t.thumb
                      ? <img src={t.thumb} alt="" loading="lazy" width={540} height={960} />
                      : <span className="tm__thumb-title">{t.title}</span>}
                    <span className="tm__thumb-play" aria-hidden="true">▶</span>
                  </button>
                  <div className="tm__card-head">
                    <span className="tm__card-n">{t.n}</span>
                    <button type="button" className="tm__play" onClick={() => play(t.at)} aria-label={`Play the ${t.title} clip`}>▶ Play clip</button>
                  </div>
                  <h3>{t.title}</h3>
                  <p className="tm__tagline">{t.tagline}</p>
                  <p>{t.body}</p>
                  <dl className="tm__meta">
                    <div><dt>Best for</dt><dd>{t.bestFor}</dd></div>
                    <div><dt>Format</dt><dd>{t.format}</dd></div>
                  </dl>
                </motion.article>
              ))}
            </motion.div>
          </div>
        </section>

        <section className="tm__how section">
          <div className="container tm__how-in">
            <motion.div variants={stagger(0.08)} initial="hidden" whileInView="show" viewport={inView}>
              <motion.p className="eyebrow" variants={fadeUp}>How it works</motion.p>
              <motion.h2 variants={fadeUp}>Pick a type. Send a brief. Approve the cut.</motion.h2>
              <motion.ol className="tm__steps" variants={fadeUp}>
                <li><b>Choose the video type.</b> Twin Story, AI Twin Reacts, AI Podcast, AI Explainer, Twin Motion or Cinematic. Not sure? Tell XAPPY what you want to say and it will suggest one.</li>
                <li><b>Send the brief.</b> Your script or key message, plus whatever the type needs: a clip to react to, product screens, a guest topic, photos for B-roll. A few lines is enough.</li>
                <li><b>We produce it.</b> Your AI twin is built once from a few photos and a short voice sample. The XAPPX media team and XAPPY's agents handle script, voice, visuals and edit.</li>
                <li><b>You approve, we deliver.</b> Nothing goes out until you say so. Finished videos land in your Twin Vault, sized for the channels you choose.</li>
              </motion.ol>
            </motion.div>
            <motion.figure className="xappy tm__xappy" variants={fadeUp} initial="hidden" whileInView="show" viewport={inView}>
              <img src="/xappy-face.png" alt="" width="40" height="40" />
              <figcaption><span className="xappy__who">XAPPY explains</span><p>Think of it as a media department that never sleeps. You decide what gets said; we handle the cameras, the microphones and the schedule.</p></figcaption>
            </motion.figure>
          </div>
        </section>

        <ContactSection defaultProduct="Twin Media" />
      </main>
      <Footer />
    </>
  );
}
