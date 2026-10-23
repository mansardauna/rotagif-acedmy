import { publicService } from "@/lib/services/public.service";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, Calendar, User, Tag } from "lucide-react";
import PTA from "@/components/globalComp/PTA";
import ShareButton from "@/components/globalComp/ShareButton";
import AdSenseUnit from "@/components/globalComp/AdSenseUnit";
import { safeRichTextHtml } from "@/lib/sanitizeRichText";

export const dynamic = "force-dynamic";

const formatDate = (dateStr: string) => {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  } catch {
    return dateStr;
  }
};

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await publicService.getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const authorName =
    typeof post.author === "object" && post.author?.name
      ? post.author.name
      : typeof post.author === "string"
        ? post.author
        : null;

  const formattedDate = formatDate(post.date);

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-dm-sans overflow-x-hidden selection:bg-pink-100 selection:text-pink-900">
      {/* Cinematic Hero Section */}
      <div className="relative w-full h-[60vh] md:h-[70vh] min-h-[500px] flex items-end pb-12 md:pb-24 pt-32">
        <Image
          src={post.image || "/wh.jpg"}
          alt={post.title}
          fill
          className="object-cover"
          priority
        />
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
        <div className="absolute inset-0 bg-black/20" /> {/* Dimmer */}

        <div className="relative z-10 max-w-[1260px] mx-auto w-full px-5 md:px-10">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors mb-8 group backdrop-blur-sm bg-white/10 px-4 py-2 rounded-full text-sm font-medium border border-white/20"
          >
            <ChevronLeft size={16} className="transition-transform group-hover:-translate-x-1" />
            Back to Blog
          </Link>

          <div className="max-w-4xl">
            {post.category && (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-pink-500 text-white rounded-full text-xs font-bold uppercase tracking-widest mb-6 shadow-lg shadow-pink-500/30">
                {post.category}
              </div>
            )}
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white mb-6 font-cal-sans leading-[1.1] tracking-tight drop-shadow-lg">
              {post.title}
            </h1>
          </div>
        </div>
      </div>

      {/* Main Content & Sticky Sidebar */}
      <section className="max-w-[1260px] mx-auto px-5 md:px-10 py-16 md:py-24 relative">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 items-start">
          {/* Left Column: Rich Text Content */}
          <div className="flex-1 min-w-0 w-full">
            {post.tldr && (
              <div className="bg-pink-50 border border-pink-100 rounded-2xl px-6 py-5 mb-10">
                <p className="text-gray-700 leading-relaxed">{post.tldr}</p>
              </div>
            )}
            {post.description && (
              <p className="text-gray-500 text-xl md:text-2xl font-light italic mb-10 leading-relaxed">
                &ldquo;{post.description}&rdquo;
              </p>
            )}
            <div
              className="blog-article-content prose prose-lg md:prose-xl max-w-none w-full break-words
                prose-headings:font-cal-sans prose-headings:text-gray-900 prose-headings:font-bold
                prose-p:text-gray-600 prose-p:leading-[1.8]
                prose-a:text-pink-600 hover:prose-a:text-pink-700
                prose-img:rounded-3xl prose-img:shadow-2xl
                prose-strong:text-gray-900 prose-li:text-gray-600
                prose-blockquote:border-pink-500 prose-blockquote:bg-pink-50 prose-blockquote:px-6 prose-blockquote:py-2 prose-blockquote:rounded-r-2xl prose-blockquote:italic"
              dangerouslySetInnerHTML={{ __html: safeRichTextHtml(post.content || "") }}
            />

            <AdSenseUnit slot="0000000000" />
          </div>

          {/* Right Column: Sticky Details Card */}
          <div className="w-full lg:w-[400px] shrink-0 lg:sticky lg:top-32">
            <div className="bg-white/80 backdrop-blur-xl border border-gray-200/60 p-8 rounded-[32px] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.05)] flex flex-col gap-8 relative overflow-hidden">
              {/* Subtle top glare */}
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-80" />

              <h3 className="font-cal-sans text-2xl font-bold text-gray-900">Story Details</h3>

              <div className="flex flex-col gap-6">
                {authorName && (
                  <div className="flex items-start gap-4 group">
                    <div className="w-12 h-12 shrink-0 flex items-center justify-center bg-gray-50 rounded-2xl text-gray-900 border border-gray-100 transition-colors group-hover:bg-pink-50 group-hover:text-pink-600 group-hover:border-pink-100">
                      <User size={22} strokeWidth={1.5} />
                    </div>
                    <div className="flex flex-col pt-1">
                      <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Author</span>
                      <p className="font-semibold text-lg text-gray-900">{authorName}</p>
                    </div>
                  </div>
                )}

                {formattedDate && (
                  <div className="flex items-start gap-4 group">
                    <div className="w-12 h-12 shrink-0 flex items-center justify-center bg-gray-50 rounded-2xl text-gray-900 border border-gray-100 transition-colors group-hover:bg-pink-50 group-hover:text-pink-600 group-hover:border-pink-100">
                      <Calendar size={22} strokeWidth={1.5} />
                    </div>
                    <div className="flex flex-col pt-1">
                      <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Published</span>
                      <p className="font-semibold text-lg text-gray-900">{formattedDate}</p>
                    </div>
                  </div>
                )}

                {post.category && (
                  <div className="flex items-start gap-4 group">
                    <div className="w-12 h-12 shrink-0 flex items-center justify-center bg-gray-50 rounded-2xl text-gray-900 border border-gray-100 transition-colors group-hover:bg-pink-50 group-hover:text-pink-600 group-hover:border-pink-100">
                      <Tag size={22} strokeWidth={1.5} />
                    </div>
                    <div className="flex flex-col pt-1">
                      <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">Category</span>
                      <p className="font-semibold text-lg text-gray-900 leading-tight">{post.category}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-gray-100 flex flex-col gap-3">
                <Link
                  href="/donate"
                  className="w-full py-4 bg-pink-600 hover:bg-pink-700 text-white rounded-2xl font-bold text-center transition-all shadow-lg shadow-pink-600/20 hover:shadow-pink-600/40 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                >
                  Support our cause
                </Link>

                <ShareButton
                  title={post.title}
                  label="Share Story"
                  heading="Share this story"
                  className="w-full py-4 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-2xl font-semibold text-center transition-colors border border-gray-200 flex items-center justify-center gap-2"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Global CTA Section */}
      <div className="bg-white border-t border-gray-100">
        <PTA />
      </div>
    </div>
  );
}
