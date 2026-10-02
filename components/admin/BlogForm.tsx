"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { BlogPost } from "@/types/blog";
import Button from "@/components/ui/Button";
import { Save, X, Image as ImageIcon, User, Tag, Upload, Link as LinkIcon, Code } from "lucide-react";
import { adminService } from "@/lib/services/admin.service";
import { normalizeRichTextHtml, autoLinkHtml } from "@/lib/utils";
import { loadQuillWithAutoLink } from "@/lib/quillAutoLink";
import "react-quill-new/dist/quill.snow.css";

// Dynamic import for React Quill to avoid SSR issues
// Kept at file level (not inside the component) so the editor options keep the
// same identity between renders and Quill isn't re-created on every keystroke.
const modules = {
  autoLink: true,
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["link", "image"],
    ["clean"],
  ],
};

const ReactQuill = dynamic(loadQuillWithAutoLink, {
  ssr: false,
  loading: () => <div className="h-64 bg-gray-100 animate-pulse rounded-lg" />,
});

const AUTHOR_ROLES = ["Editor", "Executive Director", "Advisory Board", "Operations"];

interface BlogFormProps {
  initialData?: BlogPost;
  onSubmit: (data: BlogPost, imageFile?: File | null) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

// Mirrors the backend's slugify (src/routes/adminBlog.js): lowercase, hyphens,
// capped at 80 chars, so the suggested slug matches what the server would make.
function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

export default function BlogForm({ initialData, onSubmit, onCancel, isLoading }: BlogFormProps) {
  const [showHtmlSource, setShowHtmlSource] = useState(false);
  // A picked file is kept separate from formData.image (which stays a plain
  // URL) and uploaded via its own endpoint after the post is saved — see
  // handleImageUpload for why this can't just write into formData.image.
  const [pendingImageFile, setPendingImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [formData, setFormData] = useState<BlogPost>(
    initialData || {
      id: "",
      slug: "",
      title: "",
      description: "",
      tldr: "",
      content: "",
      image: "",
      date: new Date().toISOString().split("T")[0],
      category: "News",
      status: "draft",
      author: { name: "", role: "", image: "" },
    }
  );

  // Once the admin types a slug themselves (or the post already has one),
  // stop overwriting it as the title changes; otherwise it follows the title.
  const [slugTouched, setSlugTouched] = useState(!!initialData?.slug);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === "slug") setSlugTouched(true);
    if (name === "title" && !slugTouched) {
      setFormData((prev) => ({ ...prev, title: value, slug: slugify(value) }));
      return;
    }
    if (name.startsWith("author.")) {
      const authorField = name.split(".")[1];
      setFormData((prev) => ({
        ...prev,
        author: { ...prev.author, [authorField]: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  // Must store Quill's own HTML untouched: the editor is controlled, and
  // rewriting it here (nbsp -> space) makes value differ from Quill's contents
  // on every change, so it re-sets itself and re-fires onChange forever
  // (freezes the tab on paste). Normalizing happens once, at submit time.
  const handleContentChange = (content: string) => {
    setFormData((prev) => ({ ...prev, content }));
  };

  // Pasting from Word/Docs/AI drafts often carries real non-breaking spaces,
  // which leaves published prose with no valid line-wrap points.
  // Also guarantees a slug is sent even if the field was cleared by hand.
  const withNormalizedContent = (data: BlogPost): BlogPost => ({
    ...data,
    slug: data.slug.trim() || slugify(data.title),
    content: autoLinkHtml(normalizeRichTextHtml(data.content || "")),
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Please upload a valid image file");
      return;
    }

    // readAsDataURL here is only ever for this local <img> preview, never
    // sent to the server — the real file goes to onSubmit and gets
    // uploaded through its own endpoint once the post exists. Embedding
    // the data: URI itself into coverImageUrl (the old behavior) was what
    // ballooned every post to 2-3MB of base64 text.
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
    setPendingImageFile(file);
  };

  const handleSave = (status: "draft" | "published") => {
    setFormData((prev) => ({ ...prev, status }));
    onSubmit(withNormalizedContent({ ...formData, status }), pendingImageFile);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Default to current status if triggered by Enter key
    onSubmit(withNormalizedContent(formData), pendingImageFile);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 bg-white p-8 rounded-2xl border border-gray-100 shadow-sm relative overflow-hidden">
      {/* Status indicator pill overlay */}
      <div className={`absolute top-0 right-0 px-6 py-2 text-[10px] font-black uppercase tracking-[0.2em] rounded-bl-2xl ${
        formData.status === 'published' ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'
      }`}>
        {formData.status}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
        {/* Left Column: Basic Info */}
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Blog Title</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter post title"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">
              Slug <span className="font-normal text-gray-400">(optional — generated from the title if left blank)</span>
            </label>
            <input
              type="text"
              name="slug"
              value={formData.slug}
              onChange={handleChange}
              placeholder="how-to-start-ai"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Short excerpt for the card..."
              rows={3}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black transition-all resize-none"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700">
              TL;DR <span className="font-normal text-gray-400">(optional — a 2-3 sentence summary shown at the top of the post)</span>
            </label>
            <textarea
              name="tldr"
              value={formData.tldr || ""}
              onChange={handleChange}
              placeholder="e.g. Girls who get early exposure to tech are far more likely to pursue it as a career — here's what's working across Africa right now."
              rows={2}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black transition-all resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Category</label>
              <div className="relative">
                <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black transition-all appearance-none"
                >
                  <option value="Success Story">Success Story</option>
                  <option value="Resource">Resource</option>
                  <option value="News">News</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700">Date</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
                required
              />
            </div>
          </div>
        </div>

        {/* Right Column: Meta & Author */}
        <div className="space-y-6">
          <div className="space-y-4">
            <label className="text-sm font-semibold text-gray-700">Cover Image</label>
            <div className="space-y-4">
              {/* Clickable Image Preview */}
              <div 
                onClick={() => document.getElementById('blog-image-upload')?.click()}
                className="relative aspect-video w-full rounded-2xl bg-gray-50 overflow-hidden border-2 border-dashed border-gray-100 flex items-center justify-center cursor-pointer transition-all hover:bg-gray-100 group shadow-inner"
              >
                {imagePreview || formData.image ? (
                  <img src={imagePreview || formData.image} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-6">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                      <Upload size={24} className="text-secondary" />
                    </div>
                    <p className="text-sm font-bold text-gray-900">Click to upload image</p>
                    <p className="text-xs text-gray-500 mt-1">PNG, JPG (Recommended: 1200x630px, 16:9) up to 10MB</p>
                  </div>
                )}
              </div>

              {/* URL Input with Icon */}
              <div className="relative">
                <LinkIcon size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  name="image"
                  value={formData.image}
                  onChange={(e) => {
                    // Typing a URL means "use this instead of the picked
                    // file" — clear the pending upload so it doesn't win.
                    setPendingImageFile(null);
                    setImagePreview("");
                    handleChange(e);
                  }}
                  placeholder="...or paste image URL link"
                  className="w-full pl-11 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-secondary/5 focus:border-secondary transition-all text-xs font-medium"
                />
              </div>

              <input
                id="blog-image-upload"
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleImageUpload}
              />
            </div>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl space-y-4">
            <h4 className="text-sm font-bold text-gray-900 border-b pb-2">Author Details</h4>
            <div className="space-y-3">
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  name="author.name"
                  value={formData.author.name}
                  onChange={handleChange}
                  placeholder="Author Name"
                  className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-black/5 focus:border-black transition-all"
                  required
                />
              </div>
              <select
                name="author.role"
                value={formData.author.role || ""}
                onChange={handleChange}
                className="w-full px-4 py-2 bg-white border border-gray-200 rounded-lg focus:ring-2 focus:ring-black/5 focus:border-black transition-all appearance-none"
              >
                <option value="">Select Author Role</option>
                {AUTHOR_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
                {formData.author.role && !AUTHOR_ROLES.includes(formData.author.role) && (
                  <option value={formData.author.role}>{formData.author.role}</option>
                )}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Content Editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-gray-700">Article Content</label>
          <button
            type="button"
            onClick={() => setShowHtmlSource((prev) => !prev)}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-black transition-colors"
          >
            <Code size={14} />
            {showHtmlSource ? "Back to Visual Editor" : "Paste HTML Source"}
          </button>
        </div>
        {showHtmlSource ? (
          <>
            <textarea
              value={formData.content}
              onChange={(e) => handleContentChange(e.target.value)}
              placeholder="<p>Paste raw HTML here...</p>"
              className="w-full h-96 p-4 bg-white border border-gray-200 rounded-xl font-mono text-xs focus:ring-2 focus:ring-black/5 focus:border-black transition-all resize-none"
              spellCheck={false}
            />
            <p className="text-xs text-gray-400">
              Pasting HTML tags directly into the visual editor below will show them as literal
              text, not formatting — paste raw HTML here instead, then switch back to Visual
              Editor to keep editing normally.
            </p>
          </>
        ) : (
          <div className="blog-content-editor bg-white rounded-xl border border-gray-200">
            <ReactQuill
              value={formData.content}
              onChange={handleContentChange}
              modules={modules}
              className="h-96"
              theme="snow"
            />
          </div>
        )}
      </div>

      {/* The toolbar used to scroll away with the rest of the page once a
          post got long enough to need scrolling while typing — pinning it
          just below the admin topbar (h-20, sticky z-30) keeps formatting
          controls reachable no matter how far down the content you are. */}
      <style jsx global>{`
        .blog-content-editor .ql-toolbar.ql-snow {
          position: sticky;
          top: 5rem;
          z-index: 20;
          background: #fff;
          border-top-left-radius: 0.75rem;
          border-top-right-radius: 0.75rem;
        }
        /* The wrapper's overflow-hidden had to go for sticky to track page
           scroll instead of being clipped to it, so the editor body needs
           its own bottom rounding to still match the wrapper's rounded-xl. */
        .blog-content-editor .ql-container.ql-snow {
          border-bottom-left-radius: 0.75rem;
          border-bottom-right-radius: 0.75rem;
          overflow: hidden;
        }
      `}</style>

      <div className="flex flex-col md:flex-row justify-end gap-4 pt-8 border-t">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="px-8 border-gray-200 hover:bg-gray-50 bg-white text-black order-3 md:order-1"
        >
          <X size={18} className="mr-2" />
          Cancel
        </Button>
        
        <div className="flex gap-4 order-1 md:order-2 grow md:grow-0">
          <Button
            type="button"
            variant="outline"
            disabled={isLoading}
            onClick={() => handleSave("draft")}
            className={`flex-1 md:flex-none px-6 border-amber-200 text-amber-700 hover:bg-amber-50 bg-white ${formData.status === 'draft' ? 'ring-2 ring-amber-500/20' : ''}`}
          >
            <Save size={18} className="mr-2" />
            {formData.status === 'published' ? 'Revert to Draft' : 'Save as Draft'}
          </Button>
          
          <Button
            type="button"
            variant="primary"
            disabled={isLoading}
            onClick={() => handleSave("published")}
            className="flex-1 md:flex-none px-10 bg-secondary text-white hover:bg-secondary/90 shadow-xl shadow-secondary/20"
          >
            {formData.status === 'published' ? "Update Post" : "Publish Now"}
          </Button>
        </div>
      </div>
    </form>
  );
}
