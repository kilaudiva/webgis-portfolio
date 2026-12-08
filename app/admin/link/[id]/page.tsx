import LinkProjectForm from "@/components/admin/LinkProjectForm";

export default function EditLinkProject({ params }: { params: { id: string } }) {
  return <LinkProjectForm id={params.id} />;
}
