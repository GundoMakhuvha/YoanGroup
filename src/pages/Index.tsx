import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Building2, FileText, BarChart3, Video } from "lucide-react";
import heroImage from "@/assets/construction-hero.jpg";
import yoanLogo from "@/assets/yoan-logo.png";

const Index = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Building2,
      title: "Project Management",
      description: "Organize and track all your construction projects in one place",
    },
    {
      icon: FileText,
      title: "Document Control",
      description: "Upload and manage building plans, site photos, and reports",
    },
    {
      icon: BarChart3,
      title: "Bill of Quantities",
      description: "Create, edit, and export detailed BOQ with automatic calculations",
    },
    {
      icon: Video,
      title: "Progress Tracking",
      description: "Upload site media and document project progress over time",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={yoanLogo} alt="Yoan Group" className="h-10 w-auto" />
            <span className="text-xl font-bold">Yoan Group</span>
          </div>
          <Button onClick={() => navigate("/auth")} variant="professional">
            Get Started
          </Button>
        </div>
      </header>

      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src={heroImage}
            alt="Construction site"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-hero opacity-70" />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6 text-foreground">
              Construction Project Management
              <span className="block text-primary mt-2">Made Simple</span>
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-8">
              Manage plans, BOQs, and progress documentation all in one powerful platform
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              
              <Button onClick={() => navigate("/auth")} size="xl" variant="outline">
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Everything You Need</h2>
            <p className="text-xl text-muted-foreground">
              Professional tools for construction documentation and management
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="text-center p-6 rounded-lg bg-card border hover:shadow-lg transition-all"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                  <feature.icon className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-xl text-muted-foreground mb-8">
            Join Yoan Group's project management platform today
          </p>
          <Button onClick={() => navigate("/auth")} size="xl" variant="hero">
            Create Your Account
          </Button>
        </div>
      </section>

      <footer className="bg-card border-t py-8">
        <div className="container mx-auto px-4 text-center text-muted-foreground">
          <p>© 2024 Yoan Group. All rights reserved.</p>
          <p>Developed By: Capvtal Innovtaions</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
