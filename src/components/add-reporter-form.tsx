
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { toast } from "@/hooks/use-toast"
import type { Reporter } from "@/lib/types"
import { BRANCHES } from "@/lib/types"
import { useAppContext } from "@/context/app-context"
import { Input } from "./ui/input"
import { useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"

const addReporterFormSchema = z.object({
  name: z.string().min(1, "Reporter name is required."),
  email: z.string().email("Please enter a valid email address."),
  status: z.enum(['Active', 'Inactive']),
  branch: z.string().min(1, "Branch selection is required."),
})

type AddReporterFormValues = z.infer<typeof addReporterFormSchema>

type AddReporterFormProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onReporterAdded: (reporter: Omit<Reporter, 'id'>) => void
  onReporterEdited: (reporter: Reporter) => void
  reporter: Reporter | null
}

export function AddReporterForm({ isOpen, onOpenChange, onReporterAdded, onReporterEdited, reporter }: AddReporterFormProps) {
  const { userBranch } = useAppContext();
  const form = useForm<AddReporterFormValues>({
    resolver: zodResolver(addReporterFormSchema),
    defaultValues: {
      name: "",
      email: "",
      status: "Active",
      branch: "HQ",
    }
  })

  const isEditMode = !!reporter;

  useEffect(() => {
    if (isOpen) {
        if (isEditMode && reporter) {
            form.reset({
                ...reporter,
                branch: reporter.branch || "HQ",
            });
        } else {
            form.reset({
                name: "",
                email: "",
                status: "Active",
                branch: userBranch || "HQ",
            });
        }
    }
  }, [isOpen, isEditMode, reporter, form, userBranch]);

  async function onSubmit(data: AddReporterFormValues) {
    try {
        if (isEditMode && reporter) {
            onReporterEdited({ ...reporter, ...data });
            toast({
                title: "Reporter Updated",
                description: `${data.name}'s details have been updated.`,
            });
        } else {
            onReporterAdded(data);
            toast({
                title: "Reporter Added",
                description: `${data.name} has been added.`,
            });
        }
        onOpenChange(false);
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to ${isEditMode ? 'update' : 'add'} the reporter. Please try again.`,
        });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Reporter' : 'Add New Reporter'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reporter Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Alex Johnson" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. alex@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="branch"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Branch (ສາຂາ)</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    value={field.value} 
                    disabled={userBranch !== "HQ"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select branch" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BRANCHES.map((b) => (
                        <SelectItem key={b} value={b}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
                <DialogClose asChild>
                    <Button type="button" variant="ghost">Cancel</Button>
                </DialogClose>
                <Button type="submit">{isEditMode ? 'Save Changes' : 'Add Reporter'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
    