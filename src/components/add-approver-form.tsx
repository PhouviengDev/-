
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
import type { Approver } from "@/lib/types"
import { BRANCHES } from "@/lib/types"
import { useAppContext } from "@/context/app-context"
import { Input } from "./ui/input"
import { useEffect } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"

const addApproverFormSchema = z.object({
  name: z.string().min(1, "Approver name is required."),
  mobile: z.string().min(1, "Mobile phone is required."),
  email: z.string().email("Please enter a valid email address."),
  status: z.enum(['Active', 'Inactive']),
  branch: z.string().min(1, "Branch selection is required."),
})

type AddApproverFormValues = z.infer<typeof addApproverFormSchema>

type AddApproverFormProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onApproverAdded: (approver: Omit<Approver, 'id'>) => void
  onApproverEdited: (approver: Approver) => void
  approver: Approver | null
}

export function AddApproverForm({ isOpen, onOpenChange, onApproverAdded, onApproverEdited, approver }: AddApproverFormProps) {
  const { userBranch } = useAppContext();
  const form = useForm<AddApproverFormValues>({
    resolver: zodResolver(addApproverFormSchema),
    defaultValues: {
      name: "",
      mobile: "",
      email: "",
      status: "Active",
      branch: "HQ",
    }
  })

  const isEditMode = !!approver;

  useEffect(() => {
    if (isOpen) {
        if (isEditMode && approver) {
            form.reset({
                ...approver,
                branch: approver.branch || "HQ",
            });
        } else {
            form.reset({
                name: "",
                mobile: "",
                email: "",
                status: "Active",
                branch: userBranch || "HQ",
            });
        }
    }
  }, [isOpen, isEditMode, approver, form, userBranch]);

  async function onSubmit(data: AddApproverFormValues) {
    try {
        if (isEditMode && approver) {
            onApproverEdited({ ...approver, ...data });
            toast({
                title: "Approver Updated",
                description: `${data.name}'s details have been updated.`,
            });
        } else {
            onApproverAdded(data);
            toast({
                title: "Approver Added",
                description: `${data.name} has been added.`,
            });
        }
        onOpenChange(false);
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to ${isEditMode ? 'update' : 'add'} the approver. Please try again.`,
        });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Approver' : 'Add New Approver'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Approver Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Alex Johnson" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="mobile"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mobile Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 123-456-7890" {...field} />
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
                <Button type="submit">{isEditMode ? 'Save Changes' : 'Add Approver'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
