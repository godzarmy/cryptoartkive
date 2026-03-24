import { useListLoans, useConcludeLoan } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Building, ShieldCheck, Clock, PlusCircle, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../contexts/auth-context";

export default function Loans() {
  const { data, isLoading } = useListLoans({ status: "all" });
  const concludeMutation = useConcludeLoan();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isCurator } = useAuth();

  const handleConclude = async (id: number) => {
    try {
      await concludeMutation.mutateAsync({ id });
      toast({ title: "Loan Concluded", description: "Artifact returned to vault and contract updated." });
      queryClient.invalidateQueries({ queryKey: ["/api/loans"] });
      queryClient.invalidateQueries({ queryKey: ["/api/artifacts"] });
    } catch (error: unknown) {
      toast({ title: "Operation Failed", description: (error as Error).message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-semibold mb-2">Loan Registry</h1>
          <p className="text-muted-foreground">Manage inter-institutional custodianship.</p>
        </div>
        {isCurator && (
          <Link
            href="/loans/new"
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)] whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            Initiate Loan
          </Link>
        )}
      </div>

      {/* Desktop table (hidden on mobile) */}
      <div className="glass-panel rounded-2xl overflow-hidden hidden md:block">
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
                  <tr key={loan.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="p-4">
                      <div className="font-medium">{loan.artifactTitle || `Artifact #${loan.artifactId}`}</div>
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
                      <div className="text-sm">{format(new Date(loan.startDate), "MMM d, yyyy")}</div>
                      <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {loan.durationDays} days
                      </div>
                    </td>
                    <td className="p-4">
                      {loan.status === "active" ? (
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
                      {isCurator && loan.status === "active" && (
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

      {/* Mobile card list */}
      <div className="md:hidden space-y-4">
        {isLoading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-card border border-border/50 animate-pulse" />
          ))
        ) : data?.loans.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-muted-foreground">
            No active or historical loans found.
          </div>
        ) : (
          data?.loans.map((loan) => (
            <div key={loan.id} className="glass-panel rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium leading-tight">{loan.artifactTitle || `Artifact #${loan.artifactId}`}</div>
                  <div className="text-xs text-muted-foreground font-mono mt-0.5">ID: {loan.artifactId}</div>
                </div>
                {loan.status === "active" ? (
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-semibold">
                    Active
                  </span>
                ) : (
                  <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold">
                    <CheckCircle2 className="w-3 h-3" /> Done
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Building className="w-4 h-4 shrink-0" />
                <span className="truncate">{loan.borrowerName}</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{format(new Date(loan.startDate), "MMM d, yyyy")} · {loan.durationDays}d</span>
                </div>
                {isCurator && loan.status === "active" && (
                  <button
                    onClick={() => handleConclude(loan.id)}
                    disabled={concludeMutation.isPending}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-border rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> Conclude
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
