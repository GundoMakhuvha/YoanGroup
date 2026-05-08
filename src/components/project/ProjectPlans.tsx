import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Upload, FileText, Trash2, MapPin, Clock, User, X } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";

interface ProjectPlansProps {
  projectId: string;
}

interface PlanMetadata {
  id: string;
  file_name: string;
  user_email: string;
  uploaded_at: string;
  latitude: number | null;
  longitude: number | null;
}

const MAX_PLANS = 10;

export function ProjectPlans({ projectId }: ProjectPlansProps) {
  const [files, setFiles] = useState<PlanMetadata[]>([]);
  const [uploading, setUploading] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [currentFileUrl, setCurrentFileUrl] = useState<string>("");
  const [currentFileName, setCurrentFileName] = useState<string>("");
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isAdmin } = useAdmin();

  useEffect(() => {
    fetchFiles();
  }, [projectId]);

  useEffect(() => {
    files.forEach(f => {
      const ext = f.file_name.toLowerCase().split('.').pop() || '';
      if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext) && !thumbnails[f.file_name]) {
        loadThumbnail(f.file_name);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files]);

  const loadThumbnail = async (fileName: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const filePath = `${user.id}/${projectId}/plans/${fileName}`;
      const { data } = await supabase.storage
        .from("project-files")
        .createSignedUrl(filePath, 3600);
      if (data?.signedUrl) {
        setThumbnails(prev => ({ ...prev, [fileName]: data.signedUrl }));
      }
    } catch (e) {
      console.error("thumb error", e);
    }
  };

  const fetchFiles = async () => {
    try {
      const { data, error } = await supabase
        .from("plan_metadata")
        .select("*")
        .eq("project_id", projectId)
        .order("uploaded_at", { ascending: false });

      if (error) throw error;
      setFiles(data || []);
    } catch (error: any) {
      toast.error("Failed to load files");
    }
  };

  const getLocation = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject);
    });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const remaining = MAX_PLANS - files.length;
    if (remaining <= 0) {
      toast.error(`Maximum of ${MAX_PLANS} plans reached`);
      e.target.value = "";
      return;
    }
    const toUpload = selected.slice(0, remaining);
    if (selected.length > remaining) {
      toast.warning(`Only uploading ${remaining} of ${selected.length} files (max ${MAX_PLANS} total)`);
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      let latitude: number | null = null;
      let longitude: number | null = null;
      try {
        const position = await getLocation();
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      } catch (geoError) {
        console.warn("Could not get location:", geoError);
      }

      let success = 0;
      for (const file of toUpload) {
        const filePath = `${user.id}/${projectId}/plans/${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from("project-files")
          .upload(filePath, file);
        if (uploadError) {
          toast.error(`Failed: ${file.name}`);
          continue;
        }
        const { error: metadataError } = await supabase
          .from("plan_metadata")
          .insert({
            project_id: projectId,
            file_name: file.name,
            user_email: user.email || "",
            latitude,
            longitude,
          });
        if (metadataError) {
          toast.error(`Metadata failed: ${file.name}`);
          continue;
        }
        success++;
      }

      if (success > 0) toast.success(`${success} file(s) uploaded`);
      fetchFiles();
    } catch (error: any) {
      toast.error(error.message || "Failed to upload");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (fileName: string, metadataId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const filePath = `${user.id}/${projectId}/plans/${fileName}`;
      
      const { error: storageError } = await supabase.storage
        .from("project-files")
        .remove([filePath]);

      if (storageError) throw storageError;

      const { error: metadataError } = await supabase
        .from("plan_metadata")
        .delete()
        .eq("id", metadataId);

      if (metadataError) throw metadataError;

      toast.success("File deleted successfully!");
      fetchFiles();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete file");
    }
  };

  const viewFile = async (fileName: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const filePath = `${user.id}/${projectId}/plans/${fileName}`;
      const { data } = await supabase.storage
        .from("project-files")
        .createSignedUrl(filePath, 3600);

      if (data?.signedUrl) {
        if (fileName.toLowerCase().endsWith('.dwg')) {
          window.open(data.signedUrl, "_blank");
          toast.info("DWG files open in a new tab for download");
        } else {
          setCurrentFileUrl(data.signedUrl);
          setCurrentFileName(fileName);
          setViewDialogOpen(true);
        }
      }
    } catch (error: any) {
      toast.error("Failed to view file");
    }
  };

  const getFileType = (fileName: string) => {
    const ext = fileName.toLowerCase().split('.').pop();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')) return 'image';
    if (ext === 'pdf') return 'pdf';
    return 'unknown';
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Building Plans</CardTitle>
          <CardDescription>Upload and manage your project plans (PDF, DWG, images)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isAdmin && (
            <div className="flex items-center gap-4">
              <Input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.dwg,.png,.jpg,.jpeg"
                multiple
                onChange={handleUpload}
                disabled={uploading || files.length >= MAX_PLANS}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || files.length >= MAX_PLANS}
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? "Uploading..." : `Upload plans (${files.length}/${MAX_PLANS})`}
              </Button>
            </div>
          )}

          {files.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed rounded-lg">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No plans uploaded yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {files.map((file) => {
                const isImage = getFileType(file.file_name) === 'image';
                return (
                <div key={file.id} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3 gap-3">
                    {isImage && thumbnails[file.file_name] ? (
                      <button
                        onClick={() => viewFile(file.file_name)}
                        className="flex-shrink-0"
                      >
                        <img
                          src={thumbnails[file.file_name]}
                          alt={file.file_name}
                          className="h-20 w-20 sm:h-24 sm:w-24 rounded object-cover border hover:opacity-80 transition"
                        />
                      </button>
                    ) : (
                      <FileText className="h-5 w-5 text-primary flex-shrink-0 mt-1" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{file.file_name}</p>
                      <button
                        onClick={() => viewFile(file.file_name)}
                        className="text-sm text-primary hover:underline"
                      >
                        View File
                      </button>
                    </div>
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(file.file_name, file.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span className="truncate">{file.user_email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      <span>{new Date(file.uploaded_at).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4" />
                      {file.latitude && file.longitude ? (
                        <a
                          href={`https://www.google.com/maps?q=${file.latitude},${file.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline truncate"
                        >
                          {file.latitude.toFixed(4)}, {file.longitude.toFixed(4)}
                        </a>
                      ) : (
                        <span>No location</span>
                      )}
                    </div>
                  </div>
                </div>
              );})}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-4xl h-[80vh]">
          <DialogHeader>
            <DialogTitle>{currentFileName}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-auto">
            {getFileType(currentFileName) === 'image' ? (
              <img 
                src={currentFileUrl} 
                alt={currentFileName}
                className="w-full h-auto object-contain"
              />
            ) : getFileType(currentFileName) === 'pdf' ? (
              <iframe
                src={currentFileUrl}
                className="w-full h-full min-h-[60vh]"
                title={currentFileName}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Preview not available for this file type</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
