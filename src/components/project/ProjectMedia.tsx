import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Upload, Image as ImageIcon, Trash2, Video, Camera } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";

interface ProjectMediaProps {
  projectId: string;
}

interface MediaItem {
  name: string;
  id: string;
  created_at: string;
  metadata?: {
    mimetype?: string;
  };
}

export function ProjectMedia({ projectId }: ProjectMediaProps) {
  const [files, setFiles] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isAdmin } = useAdmin();

  useEffect(() => {
    fetchFiles();
  }, [projectId]);

  useEffect(() => {
    files.forEach(file => {
      loadImageUrl(file.name);
    });
  }, [files]);

  const loadImageUrl = async (fileName: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const filePath = `${user.id}/${projectId}/media/${fileName}`;
      const { data } = await supabase.storage
        .from("project-files")
        .createSignedUrl(filePath, 3600);

      if (data?.signedUrl) {
        setImageUrls(prev => ({ ...prev, [fileName]: data.signedUrl }));
      }
    } catch (error) {
      console.error("Error loading image:", error);
    }
  };

  const fetchFiles = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase.storage
        .from("project-files")
        .list(`${user.id}/${projectId}/media`);

      if (error) throw error;
      setFiles(data || []);
    } catch (error: any) {
      toast.error("Failed to load files");
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const timestamp = new Date().getTime();
      const fileName = `${timestamp}-${file.name}`;
      const filePath = `${user.id}/${projectId}/media/${fileName}`;
      
      const { error } = await supabase.storage
        .from("project-files")
        .upload(filePath, file, { cacheControl: "3600", upsert: false });

      if (error) throw error;

      toast.success("File uploaded successfully!");
      fetchFiles();
    } catch (error: any) {
      toast.error(error.message || "Failed to upload file");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (fileName: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const filePath = `${user.id}/${projectId}/media/${fileName}`;
      const { error } = await supabase.storage
        .from("project-files")
        .remove([filePath]);

      if (error) throw error;

      toast.success("File deleted successfully!");
      fetchFiles();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete file");
    }
  };

  const isVideo = (file: MediaItem) => {
    return file.metadata?.mimetype?.startsWith("video/") || 
           file.name.match(/\.(mp4|mov|avi|webm)$/i);
  };

  const images = files.filter(f => !isVideo(f));
  const videos = files.filter(f => isVideo(f));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Project Media Timeline</CardTitle>
        <CardDescription>Upload photos and videos from the construction site</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:gap-4">
          <Card>
            <CardHeader className="p-3 sm:pb-2 sm:p-6">
              <CardDescription className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                <ImageIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                Photos
              </CardDescription>
              <CardTitle className="text-xl sm:text-2xl">{images.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="p-3 sm:pb-2 sm:p-6">
              <CardDescription className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                <Video className="h-3 w-3 sm:h-4 sm:w-4" />
                Videos
              </CardDescription>
              <CardTitle className="text-xl sm:text-2xl">{videos.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {isAdmin && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
            <Input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
            <input
              id="camera-input"
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleUpload}
              disabled={uploading}
              className="hidden"
            />
            <Button onClick={() => document.getElementById('camera-input')?.click()} disabled={uploading} variant="outline" className="w-full sm:w-auto">
              <Camera className="h-4 w-4 mr-2" />
              {uploading ? "Capturing..." : "Take Photo"}
            </Button>
            <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-full sm:w-auto">
              <Upload className="h-4 w-4 mr-2" />
              {uploading ? "Uploading..." : "Upload File"}
            </Button>
          </div>
        )}

        {files.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed rounded-lg">
            <Camera className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No media uploaded yet</p>
            <p className="text-sm text-muted-foreground mt-2">Start documenting your project progress</p>
          </div>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {files.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((file) => (
              <div key={file.id} className="flex gap-3 sm:gap-4 items-start border rounded-lg p-3 sm:p-4">
                <div className="w-16 h-16 sm:w-32 sm:h-32 flex-shrink-0">
                  {isVideo(file) ? (
                    <div className="w-full h-full bg-muted rounded-lg flex items-center justify-center">
                      <Video className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
                    </div>
                  ) : (
                    <img
                      src={imageUrls[file.name] || ""}
                      alt={file.name}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate text-sm sm:text-base">{file.name}</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {new Date(file.created_at).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isVideo(file) ? "Video" : "Image"}
                  </p>
                </div>
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="flex-shrink-0"
                    onClick={() => handleDelete(file.name)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
