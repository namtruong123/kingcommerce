"use client";

import React from "react";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import {
  Alignment,
  Autoformat,
  BlockQuote,
  Bold,
  ClassicEditor,
  Code,
  CodeBlock,
  Essentials,
  FontBackgroundColor,
  FontColor,
  FontFamily,
  FontSize,
  GeneralHtmlSupport,
  Heading,
  Highlight,
  HorizontalLine,
  HtmlEmbed,
  Indent,
  IndentBlock,
  Italic,
  Link,
  List,
  Paragraph,
  PasteFromOffice,
  RemoveFormat,
  SourceEditing,
  Strikethrough,
  Table,
  TableCaption,
  TableCellProperties,
  TableColumnResize,
  TableProperties,
  TableToolbar,
  Underline,
} from "ckeditor5";
import "ckeditor5/ckeditor5.css";

interface CkRichTextEditorProps {
  label: string;
  value: string;
  minHeight?: number;
  onChange: (value: string) => void;
}

export default function CkRichTextEditor({ label, value, minHeight = 280, onChange }: CkRichTextEditorProps) {
  return (
    <div className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <div className="ckeditor-scope mt-1">
        <CKEditor
          editor={ClassicEditor}
          data={value}
          config={{
            licenseKey: "GPL",
            plugins: [
              Alignment,
              Autoformat,
              BlockQuote,
              Bold,
              Code,
              CodeBlock,
              Essentials,
              FontBackgroundColor,
              FontColor,
              FontFamily,
              FontSize,
              GeneralHtmlSupport,
              Heading,
              Highlight,
              HorizontalLine,
              HtmlEmbed,
              Indent,
              IndentBlock,
              Italic,
              Link,
              List,
              Paragraph,
              PasteFromOffice,
              RemoveFormat,
              SourceEditing,
              Strikethrough,
              Table,
              TableCaption,
              TableCellProperties,
              TableColumnResize,
              TableProperties,
              TableToolbar,
              Underline,
            ],
            toolbar: {
              items: [
                "sourceEditing",
                "|",
                "undo",
                "redo",
                "|",
                "heading",
                "fontFamily",
                "fontSize",
                "fontColor",
                "fontBackgroundColor",
                "|",
                "bold",
                "italic",
                "underline",
                "strikethrough",
                "code",
                "removeFormat",
                "|",
                "bulletedList",
                "numberedList",
                "outdent",
                "indent",
                "alignment",
                "|",
                "link",
                "insertTable",
                "blockQuote",
                "horizontalLine",
                "htmlEmbed",
                "codeBlock",
              ],
              shouldNotGroupWhenFull: false,
            },
            htmlSupport: {
              allow: [
                {
                  name: /.*/,
                  attributes: true,
                  classes: true,
                  styles: true,
                },
              ],
            },
            table: {
              contentToolbar: [
                "tableColumn",
                "tableRow",
                "mergeTableCells",
                "tableProperties",
                "tableCellProperties",
                "toggleTableCaption",
              ],
            },
            link: {
              addTargetToExternalLinks: true,
              defaultProtocol: "https://",
            },
          }}
          onChange={(_, editor) => onChange(editor.getData())}
          onReady={(editor) => {
            const editable = editor.ui.view.editable.element;
            if (editable) {
              editable.style.minHeight = `${minHeight}px`;
            }
          }}
        />
      </div>
      <p className="mt-1 text-xs font-medium text-slate-500">Có thể soạn văn bản, tạo bảng hoặc bật Mã HTML để dán/chỉnh HTML trực tiếp.</p>
    </div>
  );
}
