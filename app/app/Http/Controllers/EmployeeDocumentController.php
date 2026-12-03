<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\EmployeeDocument;

use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;

class EmployeeDocumentController extends Controller {

	/**
	 * Document tab ka data-table yahan se aata hai.
	 *
	 * NOTE: Iska permission set `store()` ke saath MATCH karna zaroori hai,
	 * warna user save kar payega (success message dikhega) lekin table khaali
	 * rahega — kyunki pehle yahan permission fail hone par method `null`
	 * return karta tha, jisse khaali HTTP 200 response chala jata tha.
	 */
	protected function canViewDocuments($logged_user, $employee_id)
	{
		if (!$logged_user) {
			return false;
		}

		return $logged_user->can('view-details-employee')
			|| $logged_user->can('store-details-employee')
			|| $logged_user->can('modify-details-employee')
			|| $logged_user->id == $employee_id
			|| $logged_user->role_users_id == 1
			|| $logged_user->role_users_id == 3;
	}

	public function show(Employee $employee)
	{
		$logged_user = auth()->user();
		$employee_id = $employee->id;

		if (!$this->canViewDocuments($logged_user, $employee_id)) {
			return response()->json([
				'error' => __('You are not authorized'),
			], 403);
		}

		return datatables()->of(EmployeeDocument::with('DocumentType')->where('employee_id', $employee->id)->get())
			->setRowId(function ($document)
			{
				return $document->id;
			})
			->addColumn('document', function ($row)
			{
				return optional($row->DocumentType)->document_type ?? 'N/A';
			})
			->addColumn('expiry_date', function ($row)
			{
				return $row->expiry_date;
			})
			// Form me "Description" bhi bharta hai, par table me column hi nahi tha -
			// admin ki di hui info dikhai hi nahi deti thi.
			->addColumn('description', function ($row)
			{
				return $row->description;
			})
			// Har row ka apna download route hota hai, isliye URL server par banta hai.
			// Table ka "File" column is URL ko `document_file` ke saath milakar
			// "file ka naam + View" dikhata hai.
			->addColumn('file_url', function ($row)
			{
				return $row->document_file ? route('documents_document.download', $row->id) : '';
			})
			->addColumn('title', function ($row)
			{
				// File link ab alag "File" column me hai, isliye Title sirf text hai -
				// duplicate link nahi.
				return $row->document_title;
			})
			->addColumn('action', function ($data) use ($logged_user, $employee_id)
			{
				if ($logged_user->can('store-details-employee') || $logged_user->can('modify-details-employee') || $logged_user->role_users_id == 1 || $logged_user->role_users_id == 3)
				{
					$button = '<button type="button" name="edit" id="' . $data->id . '" class="document_edit btn btn-primary btn-sm" title="Edit" style="border-radius: 6px; padding: 4px 8px; font-size: 12px; line-height: 1;"><i class="dripicons-pencil" style="pointer-events: none;"></i></button>';
					$button .= '&nbsp;&nbsp;';
					$button .= '<button type="button" name="delete" id="' . $data->id . '" class="document_delete btn btn-danger btn-sm" title="Delete" style="border-radius: 6px; padding: 4px 8px; font-size: 12px; line-height: 1;"><i class="dripicons-trash" style="pointer-events: none;"></i></button>';

					return $button;
				} else
				{
					return '';
				}
			})
			->rawColumns(['action'])
			->make(true);
	}

	public function store(Request $request, $employee)
	{
		$logged_user = auth()->user();
		$employee_id = is_object($employee) ? $employee->id : $employee;

		if (!$this->canViewDocuments($logged_user, $employee_id))
		{
			return response()->json(['success' => false, 'error' => __('You are not authorized')], 403);
		}

		$validator = Validator::make($request->only('document_title', 'document_type_id', 'expiry_date',
			'description', 'document_file'),
			[
				'document_title' => 'required',
				'document_type_id' => 'required',
				'expiry_date' => 'nullable',
				'document_file' => 'nullable|file|max:10240|mimes:pdf',
			]);

		if ($validator->fails())
		{
			return response()->json(['errors' => $validator->errors()->all()], 422);
		}

		$data = [];

		$data['document_title'] = $request->document_title;
		$data['employee_id'] = $employee_id;
		$data['document_type_id'] = $request->document_type_id;
		$data['expiry_date'] = $request->expiry_date;
		$data['description'] = $request->description;
		// $data['is_notify'] = $request->is_notify;

		$file = $request->document_file;

		$file_name = null;

		if (isset($file))
		{
			$file_name = $data['document_title'];
			if ($file->isValid())
			{
				$file_name = $file_name . '.' . time() . '.' . $file->getClientOriginalExtension();
				$file->storeAs('document_documents', $file_name);
				$data['document_file'] = $file_name;
			}
		}

		EmployeeDocument::create($data);

		return response()->json([
			'success' => true,
			'message' => __('Data Added successfully.'),
		]);
	}

	public function edit($id)
	{
		if (request()->ajax())
		{
			$data = EmployeeDocument::findOrFail($id);

			return response()->json(['data' => $data]);
		}
	}

	public function update(Request $request)
	{
		$id = $request->hidden_id;
		$logged_user = auth()->user();

		$document = EmployeeDocument::find($id);
		if (!$document) {
			return response()->json(['success' => false, 'error' => __('Record not found.')], 404);
		}

		// Pehle yahan `$logged_user->id == $id` check tha, jahan $id DOCUMENT ka id hai,
		// employee ka nahi — isliye normal user kabhi edit nahi kar paata tha.
		if (!$this->canViewDocuments($logged_user, $document->employee_id))
		{
			return response()->json(['success' => false, 'error' => __('You are not authorized')], 403);
		}

		$validator = Validator::make($request->only('document_title', 'document_type_id', 'expiry_date',
			'description', 'document_file'),
			[
				'document_title' => 'required',
				'document_type_id' => 'required',
				'expiry_date' => 'nullable',
				'document_file' => 'nullable|file|max:10240|mimes:jpeg,png,jpg,gif,ppt,pptx,doc,docx,pdf',
			]);

		if ($validator->fails())
		{
			return response()->json(['errors' => $validator->errors()->all()], 422);
		}

		$data = [];

		$data['document_title'] = $request->document_title;
		$data['document_type_id'] = $request->document_type_id;
		$data['expiry_date'] = $request->expiry_date;
		$data['description'] = $request->description;
		// $data['is_notify'] = $request->is_notify;


		$file = $request->document_file;

		$file_name = null;

		if (isset($file))
		{
			$this->unlink($id);
			$file_name = $data['document_title'];
			if ($file->isValid())
			{
				$file_name = $file_name . '.' . time() . '.' . $file->getClientOriginalExtension();
				$file->storeAs('document_documents', $file_name);
				$data['document_file'] = $file_name;
			}
		}

		$document->update($data);

		return response()->json([
			'success' => true,
			'message' => __('Data is successfully updated'),
		]);
	}

	public function unlink($id)
	{

		$document = EmployeeDocument::findOrFail($id);
		$file_path = $document->document_file;

		if ($file_path)
		{
			$file_path = public_path('uploads/document_documents/' . $file_path);
			if (file_exists($file_path))
			{
				unlink($file_path);
			}
		}
	}

	/**
	 * Remove the specified resource from storage.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function destroy($id)
	{
		$logged_user = auth()->user();

		$document = EmployeeDocument::find($id);
		if (!$document) {
			return response()->json(['success' => false, 'error' => __('Record not found.')], 404);
		}

		if (!$this->canViewDocuments($logged_user, $document->employee_id))
		{
			return response()->json(['success' => false, 'error' => __('You are not authorized')], 403);
		}

		$this->unlink($id);
		$document->delete();

		return response()->json([
			'success' => true,
			'message' => __('Data is successfully deleted'),
		]);
	}

	public function download($id)
	{
		$file = EmployeeDocument::findOrFail($id);

		$file_path = $file->document_file;

		$download_path = public_path("uploads/document_documents/" . $file_path);

		if (file_exists($download_path))
		{
			$response = response()->download($download_path);

			return $response;
		} else
		{
			return abort('404', __('File not Found'));
		}
	}

}
