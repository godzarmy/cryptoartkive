import { useListLoans, useConcludeLoan } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Building, ArrowRight, ShieldCheck, Clock, PlusCircle } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function Loans() {
  const { data, isLoading } = useListLoans({ status: 'all' });
  const concludeMutation = useConcludeLoan();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleConclude = async (id: number) => {
    try {
      await concludeMutation.mutateAsync({ id });
      toast({ title: "Loan Concluded", description: "Artifact returned to vault and contract updated." });
      queryClient.invalidateQueries({ queryKey: ["/api/loans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artifacts"] });
    } catch (error: any) {
      toast({ title: "Operation Failed", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl font-display font-semibold mb-2">Loan Registry</h1>
          <p className="text-muted-foreground text-lg">Manage inter-institutional custodianship.</p>
        </div>
        
        <Link href="/loans/new" className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)]">
          <PlusCircle className="w-4 h-4" />
          Initiate Loan
        </Link>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border/50 bg-white/[0.02]">
                <th className="p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Artifact</th>
                <th className="p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Borrowing Institution</th>
                <th className="p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Duration</th>
                <th className="p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                <th className="p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {isLoading ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Loading registry...</td></tr>
              ) : data?.loans.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No active or historical loans found.</td></tr>
              ) : (
                data?.loans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="p-4">
                      <div className="font-medium text-foreground">{loan.artifactTitle || `Artifact #${loan.artifactId}`}</div>
                      <div className="text-xs text-muted-foreground font-mono mt-1">ID: {loan.artifactId}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <Building className="w-4 h-4 text-muted-foreground" />
                        <span>{loan.borrowerName}</span>
                      </div>
                      {loan.borrowerAddress && (
                        <div className="text-xs font-mono text-muted-foreground mt-1 truncate max-w-[150px]">
                          {loan.borrowerAddress}
                        </div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="text-sm">
                        {format(new Date(loan.startDate), "MMM d, yyyy")}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {loan.durationDays} Days
                      </div>
                    </td>
                    <td className="p-4">
                      {loan.status === 'active' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-semibold">
                          Active Custody
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold">
                          Concluded
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {loan.status === 'active' && (
                        <button 
                          onClick={() => handleConclude(loan.id)}
                          disabled={concludeMutation.isPending}
                          className="px-4 py-1.5 bg-white/5 hover:bg-white/10 border border-border rounded text-sm font-medium transition-colors disabled:opacity-50"
                        >
                          Conclude
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
