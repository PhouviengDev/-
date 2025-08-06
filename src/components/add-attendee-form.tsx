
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
import type { Attendee } from "@/lib/types"
import { Input } from "./ui/input"
import { useEffect } from "react"

const addAttendeeFormSchema = z.object({
  name: z.string().min(1, "Attendee name is required."),
  mobile: z.string().min(1, "Mobile phone is required."),
})

type AddAttendeeFormValues = z.infer<typeof addAttendeeFormSchema>

type AddAttendeeFormProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onAttendeeAdded: (attendee: Omit<Attendee, 'id'>) => void
  onAttendeeEdited: (attendee: Attendee) => void
  attendee: Attendee | null
}

export function AddAttendeeForm({ isOpen, onOpenChange, onAttendeeAdded, onAttendeeEdited, attendee }: AddAttendeeFormProps) {
  const form = useForm<AddAttendeeFormValues>({
    resolver: zodResolver(addAttendeeFormSchema),
    defaultValues: {
      name: "",
      mobile: "",
    }
  })

  const isEditMode = !!attendee;

  useEffect(() => {
    if (isOpen) {
        if (isEditMode) {
            form.reset(attendee);
        } else {
            form.reset({
                name: "",
                mobile: "",
            });
        }
    }
  }, [isOpen, isEditMode, attendee, form]);

  async function onSubmit(data: AddAttendeeFormValues) {
    try {
        if (isEditMode && attendee) {
            onAttendeeEdited({ ...attendee, ...data });
            toast({
                title: "Attendee Updated",
                description: `${data.name}'s details have been updated.`,
            });
        } else {
            onAttendeeAdded(data);
            toast({
                title: "Attendee Added",
                description: `${data.name} has been added.`,
            });
        }
        onOpenChange(false);
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to ${isEditMode ? 'update' : 'add'} the attendee. Please try again.`,
        });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Attendee' : 'Add New Attendee'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Attendee Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Jane Smith" {...field} />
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
            <DialogFooter className="pt-4">
                <DialogClose asChild>
                    <Button type="button" variant="ghost">Cancel</Button>
                </DialogClose>
                <Button type="submit">{isEditMode ? 'Save Changes' : 'Add Attendee'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
