<?php

namespace App\Http\Controllers;
use App\Models\GradePay;
use App\Models\Gradepayvalue;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class GradepayvalueController extends Controller {

	public function index()
	{
	   // dd('hello');
		$gradepays = GradePay::all();
// 		dd($gradepays);
		if (request()->ajax())

		{
			$gradepayvalue = DB::table('gradepayvalues')
					->leftJoin('gradepays', 'gradepayvalues.gradepay_id', '=', 'gradepays.id')
					->select('gradepayvalues.*', 'gradepays.grade_pay_name as grade_pay_names')
					->get();

			return datatables()->of($gradepayvalue)
				->setRowId(function ($gradepayvalue)
				{
					return $gradepayvalue->id;
				})
				->addColumn('gradepay_id', function ($row)
				{
					return $row->grade_pay_names ?? '';
				})
				->addColumn('action', function ($data)
				{
					$button = '';
					if (auth()->user()->can('edit-gradepayvalue'))
					{
						$button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
						$button .= '&nbsp;&nbsp;';
					}
					
					// if (auth()->user()->can('delete-gradepayvalue'))
					// {
					// 	$button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
					// }

					return $button;

				})
				->rawColumns(['action','gradepay_id'])
				->make(true);
		}

		return view('organization.gradepayvalue.index', compact('gradepays'));
	}

	/**
	 * Store a newly created resource in storage.
	 *
	 * @param Request $request
	 * @return Response
	 */
	public function store(Request $request)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('store-gradepayvalue'))
		{
			

			$validator = Validator::make($request->only('gradepayvalue_name', 'gradepay_id','year','gis','status'),
				[
					'gradepayvalue_name' => 'required|unique:gradepayvalues,gradepayvalue_name',
					'gradepay_id' => 'required',
					'year' => 'required',
					'gis' => 'nullable',
					'status' => 'required',
				]
			);


			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}


			$data = [];

			$data['gradepayvalue_name'] = str_replace('&amp;', '&', $request->gradepayvalue_name);
			$data['gradepay_id'] = $request->gradepay_id;
			$data['year'] = $request->year;
			$data['gis'] = $request->gis;
			$data['status'] = $request->status;


			Gradepayvalue::create($data);

			return response()->json(['success' => __('Data Added successfully.')]);
		}

		return response()->json(['success' => __('You are not authorized')]);

	}

	/**
	 * Show the form for editing the specified resource.
	 *
	 * @param int $id
	 * @return Response
	 */
	public function edit($id)
	{
		if (request()->ajax())
		{
			$data = Gradepayvalue::findOrFail($id);
			
			return response()->json(['data' => $data]);
		}
	}

	/**
	 * Update the specified resource in storage.
	 *
	 * @param Request $request
	 * @param int $id
	 * @return Response
	 */
	public function update(Request $request)
	{
		$logged_user = auth()->user();

		if ($logged_user->can('edit-gradepayvalue'))
		{
			$id = $request->hidden_id;

			$data = $request->only('gradepayvalue_name', 'gradepay_id','year','status');


			$validator = Validator::make($request->only('gradepayvalue_name', 'gradepay_id','year','gis','status'),
				[
					'gradepayvalue_name' => 'required|unique:gradepayvalues,gradepayvalue_name,' . $id,
					'gradepay_id' => 'required',
					'year' => 'required',
					'gis' => 'nullable',
					'status' => 'required',
				]
			);

			if ($validator->fails())
			{
				return response()->json(['errors' => $validator->errors()->all()]);
			}

			$data = [];

			$data['gradepayvalue_name'] = $request->gradepayvalue_name;
			$data['gradepay_id'] = $request->gradepay_id;
			$data['year'] = $request->year;
			$data['gis'] = $request->gis;
			$data['status'] = $request->status;

			Gradepayvalue::whereId($id)->update($data);

			return response()->json(['success' => __('Data is successfully updated')]);
		} else
		{
			return response()->json(['success' => __('You are not authorized')]);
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
		if(!env('USER_VERIFIED'))
		{
			return response()->json(['error' => 'This feature is disabled for demo!']);
		}
		$logged_user = auth()->user();

		if ($logged_user->can('delete-gradepayvalue'))
		{
			Gradepayvalue::whereId($id)->delete();

			return response()->json(['success' => __('Data is successfully deleted')]);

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

		if ($logged_user->can('delete-gradepayvalue'))
		{

			$gradepayvalue_id = $request['gradepayvalueIdArray'];
			$gradepayvalue = Gradepayvalue::whereIntegerInRaw('id', $gradepayvalue_id);
			if ($gradepayvalue->delete())
			{
				return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Grade Pay Value')])]);
			} else
			{
				return response()->json(['error' => 'Error, selected gradepayvalues can not be deleted']);
			}
		}

		return response()->json(['success' => __('You are not authorized')]);
	}
}
