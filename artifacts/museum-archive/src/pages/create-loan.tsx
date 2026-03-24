import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateLoan, useListArtifacts } from "@workspace/api-client-react";
import { Building, Calendar, FileText, ArrowRight, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "../contexts/auth-context";

export default function CreateLoan() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isCurator } = useAuth();
  const { data: artifactsData } = useListArtifacts({ status: "available" });
  const createMutation = useCreateLoan();

  const [formData, setFormData] = useState({
    artifactId: 0,
    borrowerName: "",
    borrowerAddress: "",
    startDate: new Date().toISOString().split('T')[0],
    durationDays: 30,
    agreementCid: "",
    notes: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.artifactId || !formData.borrowerName) {
      toast({ title: "Validation Error", description: "Artifact and Borrower Name are required.", variant: "destructive" });
      return;
    }

    try {
      await createMutation.mutateAsync({ data: {
        ...formData,
        startDate: new Date(formData.startDate).toISOString()
      }});
      toast({ title: "Loan Registered", description: "The loan agreement has been recorded on-chain." });
      setLocation("/loans");
    } catch (error: any) {
      toast({ title: "Registration Failed", description: error.message, variant: "destructive" });
    }
  };

  if (!isCurator) {
    return (
      <div className="max-w-3xl mx-auto pb-20">
        <div className="mb-10">
          <h1 className="text-4xl font-display font-semibold mb-2">Initiate Loan</h1>
          <p className="text-muted-foreground text-lg">Transfer temporary custody securely via smart contract.</p>
        </div>
        <div className="glass-panel rounded-2xl p-12 flex flex-col items-center gap-5 text-center">
          <div className="w-14 h-14 rounded-full bg-white/5 border border-border flex items-center justify-center">
            <Lock className="w-6 h-6 text-muted-foreground" />
          </div>
          <div>
            <h2 className="text-lg font-medium mb-1">Curator Access Required</h2>
            <p className="text-sm text-muted-foreground">Log in as a curator using the sidebar to initiate loans.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-20">
      <div className="mb-10">
        <h1 className="text-4xl font-display font-semibold mb-2">Initiate Loan</h1>
        <p className="text-muted-foreground text-lg">Transfer temporary custody securely via smart contract.</p>
      </div>

      <div className="glass-panel rounded-2xl p-5 md:p-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          <div className="space-y-4">
            <h3 className="text-lg font-medium border-b border-border/50 pb-2">Asset Selection</h3>
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">Select Available Artifact</label>
              <select 
                value={formData.artifactId}
                onChange={e => setFormData({...formData, artifactId: parseInt(e.target.value)})}
                className="w-full px-4 py-3 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm appearance-none"
                required
              >
                <option value={0} disabled>Select an artifact...</option>
                {artifactsData?.artifacts.map(art => (
                  <option key={art.id} value={art.id}>{art.inventoryNumber} - {art.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium border-b border-border/50 pb-2">Borrower Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Building className="w-4 h-4"/> Institution Name</label>
                <input 
                  type="text" 
                  value={formData.borrowerName}
                  onChange={e => setFormData({...formData, borrowerName: e.target.value})}
                  className="w-full px-4 py-3 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
                  placeholder="e.g. The Metropolitan Museum of Art"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Wallet Address (Optional)</label>
                <input 
                  type="text" 
                  value={formData.borrowerAddress}
                  onChange={e => setFormData({...formData, borrowerAddress: e.target.value})}
                  className="w-full px-4 py-3 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono"
                  placeholder="0x..."
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium border-b border-border/50 pb-2">Terms</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><Calendar className="w-4 h-4"/> Start Date</label>
                <input 
                  type="date" 
                  value={formData.startDate}
                  onChange={e => setFormData({...formData, startDate: e.target.value})}
                  className="w-full px-4 py-3 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm [color-scheme:dark]"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Duration (Days)</label>
                <input 
                  type="number" 
                  min="1"
                  value={formData.durationDays}
                  onChange={e => setFormData({...formData, durationDays: parseInt(e.target.value)})}
                  className="w-full px-4 py-3 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm"
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground flex items-center gap-2"><FileText className="w-4 h-4"/> Agreement IPFS CID (Optional)</label>
              <input 
                type="text" 
                value={formData.agreementCid}
                onChange={e => setFormData({...formData, agreementCid: e.target.value})}
                className="w-full px-4 py-3 bg-black/20 border border-border rounded-lg focus:outline-none focus:border-primary text-sm font-mono text-muted-foreground"
                placeholder="Qm..."
              />
            </div>
          </div>

          <div className="pt-6">
            <button 
              type="submit"
              disabled={createMutation.isPending}
              className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all shadow-[0_0_30px_rgba(212,175,55,0.25)] flex items-center justify-center gap-2 hover:-translate-y-0.5 disabled:opacity-50"
            >
              {createMutation.isPending ? "Executing Contract..." : "Register Loan Agreement"} <ArrowRight className="w-5 h-5" />
            </button>
            <p className="text-xs text-center text-muted-foreground mt-4">
              This action will lock the artifact's transferability on the blockchain.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
