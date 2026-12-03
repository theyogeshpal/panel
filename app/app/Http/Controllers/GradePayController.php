<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use App\Models\GradePay;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;


class GradePayController extends Controller
{
	public function index()
	{
		$countries = DB::table('countries')->select('id','name')->get();
		$employees = Employee::select('id','first_name','last_name')->where('is_active',1)->where('exit_date',NULL)->get();

		if(request()->ajax())
		{
			return datatables()->of(GradePay::latest()->get())
				->addColumn('action', function($data){
					$button = '';
					if (auth()->user()->can('edit-grade_pay'))
					{
						$button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
					}

					// if (auth()->user()->can('edit-grade_pay'))
					// {
					// 		$button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
					// }

					return $button;
				})
				->rawColumns(['action'])
				->make(true);
		}
		return view('organization.grade_pay.index',compact('countries','employees'));
	}


	public function store(Request $request)
	{

		$logged_user = auth()->user();

		if ($logged_user->can('store-grade_pay'))
		{

			$validator = Validator::make($request->only('grade_pay_name', 'grade_pay_band', 'grade_pay_level','status'),
				[
					'grade_pay_name' => 'required|unique:gradepays,grade_pay_name,',
					'grade_pay_band' => 'required',
					'grade_pay_level' => 'required',
					'status' => 'required',
				]
			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];

			$data['grade_pay_name'] = $request->grade_pay_name;
			$data ['grade_pay_band'] = $request->grade_pay_band;
			$data ['grade_pay_level'] = $request->grade_pay_level;
			$data ['status'] = $request->status;


			GradePay::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}
		return response()->json(['success' => __('You are not authorized')]);
	}


	public function edit($id)
	{

		if(request()->ajax())
		{
			$data = GradePay::findOrFail($id);
			return response()->json(['data' => $data]);
		}
	}






	public function update(Request $request)
	{

		$logged_user = auth()->user();

		if ($logged_user->can('edit-grade_pay'))
		{
           $id = $request->hidden_id;

			$data = $request->only('grade_pay_name', 'grade_pay_band', 'grade_pay_level','status');

			$validator = Validator::make($request->only('grade_pay_name', 'grade_pay_band', 'grade_pay_level','status'),
				[
				    'grade_pay_name' => 'required|unique:gradepays,grade_pay_name,' . $id,
					'grade_pay_band' => 'required',
					'grade_pay_level' => 'required',
					'status' => 'required',
				]
			);



			if ($validator->fails())
			{
				return response()->json(['errors'=>$validator->errors()->all()]);
			}


			GradePay::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);

		}
		return response()->json(['success' => __('You are not authorized')]);
	}


	public function delete($id)
	{

		if(!env('USER_VERIFIED'))
		{
			return response()->json(['success' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();

		if ($logged_user->can('delete-grade_pay'))
		{
		     GradePay::whereId($id)->delete();
		     return "success";

		}
		return response()->json(['success' => __('You are not authorized')]);
	}


	public function delete_by_selection(Request $request)
	{
		if(!env('USER_VERIFIED'))
		{
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();

		if ($logged_user->can('delete-grade_pay'))
		{

			$grade_pay_id = $request['grade_payIdArray'];
			$grade_pay = GradePay::whereIntegerInRaw('id', $grade_pay_id);
			if ($grade_pay->delete())
			{
				return response()->json(['success' => __('Multi Delete',['key'=>trans('file.Grade Pay')])]);
			}
			else {
				return response()->json(['error' => 'Error selected Grade Pays can not be deleted']);
			}
		}
		return response()->json(['success' => __('You are not authorized')]);
	}


}
