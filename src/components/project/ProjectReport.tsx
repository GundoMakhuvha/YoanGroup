import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, FileText } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface ProjectReportProps {
  projectId: string;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  client_name: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  budget: number | null;
}

interface BOQItem {
  id: string;
  item_description: string;
  unit: string;
  quantity: number;
  rate: number;
  amount: number;
  category: string | null;
}

interface PlanMetadata {
  id: string;
  file_name: string;
  user_email: string;
  uploaded_at: string;
  latitude: number | null;
  longitude: number | null;
}

export function ProjectReport({ projectId }: ProjectReportProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [boqItems, setBoqItems] = useState<BOQItem[]>([]);
  const [planMetadata, setPlanMetadata] = useState<PlanMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchReportData();
  }, [projectId]);

  const fetchReportData = async () => {
    try {
      // Fetch project
      const { data: projectData, error: projectError } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();

      if (projectError) throw projectError;
      setProject(projectData);

      // Fetch BOQ items
      const { data: boqData, error: boqError } = await supabase
        .from("boq_items")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: true });

      if (boqError) throw boqError;
      setBoqItems(boqData || []);

      // Fetch plan metadata
      const { data: planData, error: planError } = await supabase
        .from("plan_metadata")
        .select("*")
        .eq("project_id", projectId)
        .order("uploaded_at", { ascending: false });

      if (planError) throw planError;
      setPlanMetadata(planData || []);
    } catch (error: any) {
      toast.error("Failed to load report data");
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = async () => {
    if (!project) return;

    setGenerating(true);
    try {
      const doc = new jsPDF();
      let yPosition = 20;

      // Title
      doc.setFontSize(20);
      doc.setTextColor(37, 99, 235); // Primary blue
      doc.text("PROJECT REPORT", 105, yPosition, { align: "center" });
      yPosition += 15;

      // Project Information
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text("Project Information", 20, yPosition);
      yPosition += 10;

      doc.setFontSize(10);
      const projectInfo = [
        ["Project Name", project.name],
        ["Client", project.client_name || "N/A"],
        ["Location", project.location || "N/A"],
        ["Status", project.status],
        ["Budget", project.budget ? `R ${project.budget.toLocaleString()}` : "N/A"],
        ["Start Date", project.start_date || "N/A"],
        ["End Date", project.end_date || "N/A"],
        ["Description", project.description || "N/A"],
      ];

      autoTable(doc, {
        startY: yPosition,
        head: [],
        body: projectInfo,
        theme: "grid",
        styles: { fontSize: 10 },
        columnStyles: {
          0: { fontStyle: "bold", fillColor: [241, 245, 249] },
        },
      });

      yPosition = (doc as any).lastAutoTable.finalY + 15;

      // Uploaded Plans
      if (planMetadata.length > 0) {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = 20;
        }

        doc.setFontSize(16);
        doc.text("Uploaded Plans", 20, yPosition);
        yPosition += 10;

        const planRows = planMetadata.map((plan) => [
          plan.file_name,
          plan.user_email,
          new Date(plan.uploaded_at).toLocaleString(),
          plan.latitude && plan.longitude
            ? `${plan.latitude.toFixed(6)}, ${plan.longitude.toFixed(6)}`
            : "N/A",
        ]);

        autoTable(doc, {
          startY: yPosition,
          head: [["File Name", "Uploaded By", "Upload Date", "Coordinates"]],
          body: planRows,
          theme: "grid",
          styles: { fontSize: 9 },
          headStyles: { fillColor: [37, 99, 235] },
        });

        yPosition = (doc as any).lastAutoTable.finalY + 15;
      }

      // Bill of Quantities
      if (boqItems.length > 0) {
        if (yPosition > 250) {
          doc.addPage();
          yPosition = 20;
        }

        doc.setFontSize(16);
        doc.text("Bill of Quantities", 20, yPosition);
        yPosition += 10;

        const boqRows = boqItems.map((item) => [
          item.item_description,
          item.unit,
          item.quantity.toString(),
          `R ${item.rate.toLocaleString()}`,
          `R ${(item.quantity * item.rate).toLocaleString()}`,
          item.category || "N/A",
        ]);

        const totalAmount = boqItems.reduce((sum, item) => sum + item.quantity * item.rate, 0);

        autoTable(doc, {
          startY: yPosition,
          head: [["Item Description", "Unit", "Quantity", "Rate", "Amount", "Category"]],
          body: boqRows,
          foot: [["", "", "", "TOTAL", `R ${totalAmount.toLocaleString()}`, ""]],
          theme: "grid",
          styles: { fontSize: 9 },
          headStyles: { fillColor: [37, 99, 235] },
          footStyles: { fillColor: [241, 245, 249], fontStyle: "bold" },
        });
      }

      // Save the PDF
      doc.save(`${project.name}_Report_${new Date().toISOString().split("T")[0]}.pdf`);
      toast.success("Report generated successfully");
    } catch (error: any) {
      toast.error("Failed to generate report");
      console.error("Error:", error);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8">
          <p className="text-center text-muted-foreground">Loading report data...</p>
        </CardContent>
      </Card>
    );
  }

  const totalBOQ = boqItems.reduce((sum, item) => sum + item.quantity * item.rate, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Project Report</CardTitle>
        <CardDescription>Generate a comprehensive PDF report of your project</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Plans</CardDescription>
              <CardTitle className="text-3xl">{planMetadata.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total BOQ Items</CardDescription>
              <CardTitle className="text-3xl">{boqItems.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total BOQ Amount</CardDescription>
              <CardTitle className="text-3xl">R {totalBOQ.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <div className="space-y-4">
          <h3 className="font-semibold">Report Contents</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Project information and details
            </li>
            <li className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Uploaded plans with uploader details, dates, and coordinates
            </li>
            <li className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Complete Bill of Quantities with totals
            </li>
          </ul>
        </div>

        <Button onClick={generatePDF} disabled={generating} size="lg" className="w-full">
          <Download className="h-5 w-5 mr-2" />
          {generating ? "Generating Report..." : "Generate PDF Report"}
        </Button>
      </CardContent>
    </Card>
  );
}
